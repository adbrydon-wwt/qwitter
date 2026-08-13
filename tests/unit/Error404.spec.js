import { shallowMount } from '@vue/test-utils'
import Error404 from 'src/pages/Error404.vue'

describe('Error404.vue', () => {
  let wrapper

  beforeEach(() => {
    wrapper = shallowMount(Error404, {
      global: { config: { warnHandler: () => {} } }
    })
  })

  it('has the correct component name', () => {
    expect(Error404.name).toBe('Error404')
  })

  it('renders "404" text', () => {
    expect(wrapper.html()).toContain('404')
  })

  it('renders a q-btn element pointing to "/"', () => {
    const btn = wrapper.find('q-btn')
    expect(btn.exists()).toBe(true)
    expect(btn.attributes('to')).toBe('/')
  })
})
