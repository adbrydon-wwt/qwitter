import { shallowMount } from '@vue/test-utils'
import PageAbout from 'src/pages/PageAbout.vue'

describe('PageAbout.vue', () => {
  it('has the correct component name', () => {
    expect(PageAbout.name).toBe('PageAbout')
  })

  it('renders without throwing', () => {
    expect(() => {
      shallowMount(PageAbout, {
        global: { config: { warnHandler: () => {} } }
      })
    }).not.toThrow()
  })
})
