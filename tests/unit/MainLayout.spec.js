import { shallowMount, createLocalVue } from '@vue/test-utils'
import MainLayout from 'src/layouts/MainLayout.vue'

const localVue = createLocalVue()

describe('MainLayout.vue', () => {
  let wrapper

  beforeEach(() => {
    wrapper = shallowMount(MainLayout, {
      localVue,
      mocks: {
        $route: { name: 'Home' }
      }
    })
  })

  it('initialises data with left and right both false', () => {
    expect(wrapper.vm.left).toBe(false)
    expect(wrapper.vm.right).toBe(false)
  })

  it('allows the left drawer flag to be toggled', () => {
    wrapper.vm.left = true
    expect(wrapper.vm.left).toBe(true)
    wrapper.vm.left = false
    expect(wrapper.vm.left).toBe(false)
  })
})
