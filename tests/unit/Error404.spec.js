import { shallowMount, createLocalVue } from '@vue/test-utils'
import Error404 from 'src/pages/Error404.vue'

const localVue = createLocalVue()

describe('Error404.vue', () => {
  let wrapper

  beforeEach(() => {
    wrapper = shallowMount(Error404, {
      localVue,
      // Silence unknown-component warnings for Quasar elements
      config: { silent: true }
    })
  })

  it('has the correct component name', () => {
    expect(Error404.name).toBe('Error404')
  })

  it('renders "404" text', () => {
    expect(wrapper.html()).toContain('404')
  })

  it('renders a q-btn element pointing to "/"', () => {
    // In shallowMount without registered Quasar components, q-btn renders as
    // an unknown custom element (not a stub), so we query the DOM directly.
    const btn = wrapper.find('q-btn')
    expect(btn.exists()).toBe(true)
    expect(btn.attributes('to')).toBe('/')
  })
})
