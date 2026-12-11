import { describe, expect, it } from 'vitest'
import { SHARED_HASH } from './pwa/shareTarget'
import { entryHref, graphHref, mergeHref, parseHash, relateHref, treeHref, universeGraphHref, workHref } from './router'

describe('parseHash', () => {
  it('parses home for empty or unknown hashes', () => {
    expect(parseHash('')).toEqual({ name: 'home' })
    expect(parseHash('#/')).toEqual({ name: 'home' })
    expect(parseHash('#/nope')).toEqual({ name: 'home' })
    expect(parseHash('#/entry')).toEqual({ name: 'home' })
  })

  it('parses settings and library', () => {
    expect(parseHash('#/settings')).toEqual({ name: 'settings' })
    expect(parseHash(SHARED_HASH)).toEqual({ name: 'settings', shared: true })
    expect(parseHash('#/library')).toEqual({ name: 'library' })
    expect(parseHash('#/bulk')).toEqual({ name: 'bulk' })
  })

  it('round-trips a work link', () => {
    expect(parseHash(workHref('w 1'))).toEqual({ name: 'work', id: 'w 1' })
  })

  it('round-trips an entry link', () => {
    expect(parseHash(entryHref('a b/c'))).toEqual({ name: 'entry', id: 'a b/c' })
  })

  it('round-trips a relation picker link', () => {
    expect(parseHash(relateHref('a b/c'))).toEqual({ name: 'relate', id: 'a b/c' })
    expect(relateHref('a', 'member-of')).toBe('#/entry/a/relate/member-of')
    expect(parseHash(relateHref('a b', 'member-of'))).toEqual({ name: 'relate', id: 'a b', role: 'member-of' })
  })

  it('parses trash and round-trips a merge link', () => {
    expect(parseHash('#/trash')).toEqual({ name: 'trash' })
    expect(mergeHref('a b')).toBe('#/entry/a%20b/merge')
    expect(parseHash(mergeHref('a b'))).toEqual({ name: 'merge', id: 'a b' })
  })

  it('round-trips graph and family tree links', () => {
    expect(graphHref('a b')).toBe('#/entry/a%20b/graph')
    expect(parseHash(graphHref('a b'))).toEqual({ name: 'graph', id: 'a b' })
    expect(treeHref('a')).toBe('#/entry/a/tree')
    expect(parseHash(treeHref('a b/c'))).toEqual({ name: 'tree', id: 'a b/c' })
  })

  it('round-trips the series graph, normal and full screen', () => {
    expect(universeGraphHref('u 1')).toBe('#/universe/u%201/graph')
    expect(parseHash(universeGraphHref('u 1'))).toEqual({ name: 'universe', id: 'u 1', full: false })
    expect(parseHash(universeGraphHref('u', true))).toEqual({ name: 'universe', id: 'u', full: true })
    expect(parseHash('#/universe/u')).toEqual({ name: 'home' })
  })
})
