import { describe, expect, it } from 'vitest'
import { activeTab, homeTabs, kindOfTab, NOTES_TAB } from './homeTabs'
import type { EntryKind } from './types'

const of = (...kinds: EntryKind[]) => kinds.map((kind) => ({ kind }))

describe('homeTabs', () => {
  it('always has People and Notes, Notes right after People', () => {
    expect(homeTabs([], false)).toEqual(['character', NOTES_TAB])
    expect(homeTabs(of('character'), false)).toEqual(['character', NOTES_TAB])
  })

  it('adds kinds that have entries after Notes, in tab order', () => {
    expect(homeTabs(of('item', 'place', 'character'), false)).toEqual(['character', NOTES_TAB, 'place', 'item'])
  })

  it('shows only People and Notes in reading mode', () => {
    expect(homeTabs(of('place', 'term'), true)).toEqual(['character', NOTES_TAB])
  })
})

describe('activeTab', () => {
  it('keeps Notes in both modes', () => {
    expect(activeTab(NOTES_TAB, [], false)).toBe(NOTES_TAB)
    expect(activeTab(NOTES_TAB, of('place'), true)).toBe(NOTES_TAB)
  })

  it('falls back to People when the chosen tab is not shown', () => {
    expect(activeTab('place', of('place'), false)).toBe('place')
    expect(activeTab('place', of('place'), true)).toBe('character')
    expect(activeTab('place', of('character'), false)).toBe('character')
  })
})

describe('kindOfTab', () => {
  it('maps Notes to characters and keeps kinds', () => {
    expect(kindOfTab(NOTES_TAB)).toBe('character')
    expect(kindOfTab('group')).toBe('group')
  })
})
