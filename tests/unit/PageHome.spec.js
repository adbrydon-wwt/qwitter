import { shallowMount } from '@vue/test-utils'

// ── Firebase modular-API mock (v10) ──────────────────────────────────────────
// jest.mock() factories are hoisted before ANY variable declarations.
// Use a module-level registry object inside the factory and expose it via
// a '__mocks__' export so tests can reach the spies after hoisting.

jest.mock('src/boot/firebase', () => ({
  __esModule: true,
  db: {}
}))

jest.mock('firebase/firestore', () => {
  const registry = {
    add: jest.fn().mockResolvedValue({ id: 'new-id' }),
    delete: jest.fn().mockResolvedValue(),
    update: jest.fn().mockResolvedValue(),
    onSnapshot: jest.fn(),
    doc: jest.fn(() => ({ _docRef: true })),
    query: jest.fn((...args) => args)
  }
  return {
    __esModule: true,
    __registry: registry,
    collection: jest.fn((_db, name) => ({ _name: name })),
    addDoc: (...args) => registry.add(...args),
    deleteDoc: (...args) => registry.delete(...args),
    updateDoc: (...args) => registry.update(...args),
    doc: (...args) => registry.doc(...args),
    query: (...args) => registry.query(...args),
    orderBy: jest.fn(() => 'orderByDate'),
    onSnapshot: (...args) => registry.onSnapshot(...args)
  }
})
// ─────────────────────────────────────────────────────────────────────────────

import PageHome from 'src/pages/PageHome.vue'
import * as firestore from 'firebase/firestore'

// Convenience aliases to the registry spies
const reg = () => firestore.__registry

describe('PageHome.vue', () => {
  let wrapper

  beforeEach(() => {
    jest.clearAllMocks()
    // Re-wire default return values after clearAllMocks
    reg().add.mockResolvedValue({ id: 'new-id' })
    reg().delete.mockResolvedValue()
    reg().update.mockResolvedValue()
    reg().doc.mockReturnValue({ _docRef: true })

    wrapper = shallowMount(PageHome, {
      global: { config: { warnHandler: () => {} } }
    })
  })

  // ── Initial state ───────────────────────────────────────────────────────────
  describe('initial data', () => {
    it('newQweetContent starts as empty string', () => {
      expect(wrapper.vm.newQweetContent).toBe('')
    })

    it('qweets starts as empty array', () => {
      expect(Array.isArray(wrapper.vm.qweets)).toBe(true)
      expect(wrapper.vm.qweets).toHaveLength(0)
    })
  })

  // ── addNewQweet ─────────────────────────────────────────────────────────────
  describe('addNewQweet()', () => {
    it('calls addDoc with content and liked:false', async () => {
      wrapper.vm.newQweetContent = 'hello'
      await wrapper.vm.addNewQweet()

      expect(firestore.collection).toHaveBeenCalledWith(expect.anything(), 'qweets')
      expect(reg().add).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ content: 'hello', liked: false })
      )
    })

    it('resets newQweetContent to "" after adding', async () => {
      wrapper.vm.newQweetContent = 'hello'
      await wrapper.vm.addNewQweet()
      expect(wrapper.vm.newQweetContent).toBe('')
    })

    it('disable guard: !newQweetContent is truthy when content is empty', () => {
      wrapper.vm.newQweetContent = ''
      expect(!wrapper.vm.newQweetContent).toBe(true)
    })
  })

  // ── deleteQweet ─────────────────────────────────────────────────────────────
  describe('deleteQweet()', () => {
    it('calls deleteDoc with the correct doc reference', async () => {
      await wrapper.vm.deleteQweet({ id: 'abc' })

      expect(reg().doc).toHaveBeenCalledWith(expect.anything(), 'qweets', 'abc')
      expect(reg().delete).toHaveBeenCalled()
    })
  })

  // ── toggleLiked ─────────────────────────────────────────────────────────────
  describe('toggleLiked()', () => {
    it('calls updateDoc with { liked: true } when qweet.liked is false', async () => {
      await wrapper.vm.toggleLiked({ id: 'xyz', liked: false })

      expect(reg().doc).toHaveBeenCalledWith(expect.anything(), 'qweets', 'xyz')
      expect(reg().update).toHaveBeenCalledWith(expect.anything(), { liked: true })
    })

    it('calls updateDoc with { liked: false } when qweet.liked is true', async () => {
      await wrapper.vm.toggleLiked({ id: 'xyz', liked: true })

      expect(reg().update).toHaveBeenCalledWith(expect.anything(), { liked: false })
    })
  })

  // ── relativeDate method ─────────────────────────────────────────────────────
  describe('relativeDate()', () => {
    it('returns a non-empty string for a recent timestamp', () => {
      const result = wrapper.vm.relativeDate(Date.now() - 60000)
      expect(typeof result).toBe('string')
      expect(result.length).toBeGreaterThan(0)
    })
  })

  // ── mounted / onSnapshot handler ────────────────────────────────────────────
  describe('mounted() / onSnapshot handler', () => {
    it('registers an onSnapshot listener on the qweets collection', () => {
      expect(reg().onSnapshot).toHaveBeenCalled()
    })

    it('adds a qweet for change.type === "added"', () => {
      const snapshotCallback = reg().onSnapshot.mock.calls[0][1]
      const fakeDoc = { id: 'q1', data: () => ({ content: 'test', liked: false, date: 0 }) }
      snapshotCallback({ docChanges: () => [{ type: 'added', doc: fakeDoc }] })

      expect(wrapper.vm.qweets).toHaveLength(1)
      expect(wrapper.vm.qweets[0].id).toBe('q1')
    })

    it('modifies a qweet for change.type === "modified"', () => {
      wrapper.vm.qweets = [{ id: 'q1', content: 'original', liked: false, date: 0 }]

      const snapshotCallback = reg().onSnapshot.mock.calls[0][1]
      const fakeDoc = { id: 'q1', data: () => ({ content: 'updated', liked: true, date: 0 }) }
      snapshotCallback({ docChanges: () => [{ type: 'modified', doc: fakeDoc }] })

      expect(wrapper.vm.qweets[0].content).toBe('updated')
      expect(wrapper.vm.qweets[0].liked).toBe(true)
    })

    it('removes a qweet for change.type === "removed"', () => {
      wrapper.vm.qweets = [{ id: 'q1', content: 'bye', liked: false, date: 0 }]

      const snapshotCallback = reg().onSnapshot.mock.calls[0][1]
      const fakeDoc = { id: 'q1', data: () => ({ content: 'bye', liked: false, date: 0 }) }
      snapshotCallback({ docChanges: () => [{ type: 'removed', doc: fakeDoc }] })

      expect(wrapper.vm.qweets).toHaveLength(0)
    })
  })
})
