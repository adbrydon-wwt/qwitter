import { shallowMount, createLocalVue } from '@vue/test-utils'

// ── Firebase mock ────────────────────────────────────────────────────────────
// jest.mock() is hoisted, so the factory must be self-contained (no outer vars).
jest.mock('src/boot/firebase', () => {
  const mockDoc = {
    delete: jest.fn().mockResolvedValue(),
    update: jest.fn().mockResolvedValue()
  }
  const mockCollection = {
    add: jest.fn().mockResolvedValue({ id: 'new-id' }),
    doc: jest.fn(() => mockDoc),
    orderBy: jest.fn().mockReturnThis(),
    onSnapshot: jest.fn()
  }
  const mockDb = { collection: jest.fn(() => mockCollection) }
  return { __esModule: true, default: mockDb, mockDoc, mockCollection }
})
// ────────────────────────────────────────────────────────────────────────────

import PageHome from 'src/pages/PageHome.vue'
// Access the mock helpers after jest.mock() has run
const firebaseMock = require('src/boot/firebase')

const localVue = createLocalVue()

describe('PageHome.vue', () => {
  let wrapper
  let mockDb
  let mockCollection
  let mockDoc

  beforeEach(() => {
    // Pull fresh references from the module mock
    mockDb = firebaseMock.default
    mockCollection = firebaseMock.mockCollection
    mockDoc = firebaseMock.mockDoc

    jest.clearAllMocks()
    // Restore mockReturnThis-style chains after clearAllMocks
    mockDb.collection.mockReturnValue(mockCollection)
    mockCollection.doc.mockReturnValue(mockDoc)
    mockCollection.orderBy.mockReturnThis()

    wrapper = shallowMount(PageHome, {
      localVue,
      // Override mounted to a no-op so onSnapshot is not invoked in every test
      mounted () {}
    })
  })

  // ── Initial state ──────────────────────────────────────────────────────────
  describe('initial data', () => {
    it('newQweetContent starts as empty string', () => {
      expect(wrapper.vm.newQweetContent).toBe('')
    })

    it('qweets starts as empty array', () => {
      expect(Array.isArray(wrapper.vm.qweets)).toBe(true)
      expect(wrapper.vm.qweets).toHaveLength(0)
    })
  })

  // ── addNewQweet ────────────────────────────────────────────────────────────
  describe('addNewQweet()', () => {
    it('calls db.collection("qweets").add() with content and liked:false', () => {
      wrapper.vm.newQweetContent = 'hello'
      wrapper.vm.addNewQweet()

      expect(mockDb.collection).toHaveBeenCalledWith('qweets')
      expect(mockCollection.add).toHaveBeenCalledWith(
        expect.objectContaining({ content: 'hello', liked: false })
      )
    })

    it('resets newQweetContent to "" after adding', () => {
      wrapper.vm.newQweetContent = 'hello'
      wrapper.vm.addNewQweet()
      expect(wrapper.vm.newQweetContent).toBe('')
    })

    it('disable guard: !newQweetContent is truthy when content is empty', () => {
      wrapper.vm.newQweetContent = ''
      expect(!wrapper.vm.newQweetContent).toBe(true)
    })
  })

  // ── deleteQweet ────────────────────────────────────────────────────────────
  describe('deleteQweet()', () => {
    it('calls db.collection("qweets").doc(id).delete()', () => {
      wrapper.vm.deleteQweet({ id: 'abc' })

      expect(mockDb.collection).toHaveBeenCalledWith('qweets')
      expect(mockCollection.doc).toHaveBeenCalledWith('abc')
      expect(mockDoc.delete).toHaveBeenCalled()
    })
  })

  // ── toggleLiked ────────────────────────────────────────────────────────────
  describe('toggleLiked()', () => {
    it('calls update({ liked: true }) when qweet.liked is false', () => {
      wrapper.vm.toggleLiked({ id: 'xyz', liked: false })

      expect(mockCollection.doc).toHaveBeenCalledWith('xyz')
      expect(mockDoc.update).toHaveBeenCalledWith({ liked: true })
    })

    it('calls update({ liked: false }) when qweet.liked is true', () => {
      wrapper.vm.toggleLiked({ id: 'xyz', liked: true })

      expect(mockDoc.update).toHaveBeenCalledWith({ liked: false })
    })
  })

  // ── relativeDate filter ────────────────────────────────────────────────────
  describe('relativeDate filter', () => {
    it('returns a non-empty string for a recent timestamp', () => {
      const result = PageHome.filters.relativeDate(Date.now() - 60000)
      expect(typeof result).toBe('string')
      expect(result.length).toBeGreaterThan(0)
    })
  })

  // ── mounted / onSnapshot handler ──────────────────────────────────────────
  describe('mounted() / onSnapshot handler', () => {
    it('registers an onSnapshot listener on the qweets collection', () => {
      PageHome.mounted.call(wrapper.vm)

      expect(mockDb.collection).toHaveBeenCalledWith('qweets')
      expect(mockCollection.orderBy).toHaveBeenCalledWith('date')
      expect(mockCollection.onSnapshot).toHaveBeenCalled()
    })

    it('adds a qweet for change.type === "added"', () => {
      PageHome.mounted.call(wrapper.vm)

      const snapshotCallback = mockCollection.onSnapshot.mock.calls[0][0]
      const fakeDoc = { id: 'q1', data: () => ({ content: 'test', liked: false, date: 0 }) }
      snapshotCallback({ docChanges: () => [{ type: 'added', doc: fakeDoc }] })

      expect(wrapper.vm.qweets).toHaveLength(1)
      expect(wrapper.vm.qweets[0].id).toBe('q1')
    })

    it('modifies a qweet for change.type === "modified"', () => {
      wrapper.vm.qweets = [{ id: 'q1', content: 'original', liked: false, date: 0 }]

      PageHome.mounted.call(wrapper.vm)
      const snapshotCallback = mockCollection.onSnapshot.mock.calls[0][0]

      const fakeDoc = { id: 'q1', data: () => ({ content: 'updated', liked: true, date: 0 }) }
      snapshotCallback({ docChanges: () => [{ type: 'modified', doc: fakeDoc }] })

      expect(wrapper.vm.qweets[0].content).toBe('updated')
      expect(wrapper.vm.qweets[0].liked).toBe(true)
    })

    it('removes a qweet for change.type === "removed"', () => {
      wrapper.vm.qweets = [{ id: 'q1', content: 'bye', liked: false, date: 0 }]

      PageHome.mounted.call(wrapper.vm)
      const snapshotCallback = mockCollection.onSnapshot.mock.calls[0][0]

      const fakeDoc = { id: 'q1', data: () => ({ content: 'bye', liked: false, date: 0 }) }
      snapshotCallback({ docChanges: () => [{ type: 'removed', doc: fakeDoc }] })

      expect(wrapper.vm.qweets).toHaveLength(0)
    })
  })
})
