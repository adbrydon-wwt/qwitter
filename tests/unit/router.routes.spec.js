import routes from 'src/router/routes'

describe('router/routes.js', () => {
  it('exports an array with 2 top-level entries', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(2)
  })

  it('first entry has path "/" and 2 named children', () => {
    const root = routes[0]
    expect(root.path).toBe('/')
    expect(Array.isArray(root.children)).toBe(true)
    expect(root.children).toHaveLength(2)
    const names = root.children.map(c => c.name)
    expect(names).toContain('Home')
    expect(names).toContain('About')
  })

  it('last entry is the catch-all with path "*"', () => {
    const last = routes[routes.length - 1]
    expect(last.path).toBe('*')
  })
})
