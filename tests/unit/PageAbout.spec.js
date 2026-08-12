import { shallowMount, createLocalVue } from '@vue/test-utils'
import PageAbout from 'src/pages/PageAbout.vue'

const localVue = createLocalVue()

describe('PageAbout.vue', () => {
  it('has the correct component name', () => {
    expect(PageAbout.name).toBe('PageAbout')
  })

  it('renders without throwing', () => {
    expect(() => {
      shallowMount(PageAbout, { localVue })
    }).not.toThrow()
  })
})
