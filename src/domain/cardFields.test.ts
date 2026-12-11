import { describe, expect, it } from 'vitest'
import {
  CARD_FIELDS,
  DEFAULT_CARD_FIELDS,
  isCardField,
  listOtherNames,
  normalizeCardFields,
  toggleCardField,
  visibleFilter,
  visibleSort,
  visibleSortKeys,
} from './cardFields'
import { createCharacter } from './entry'
import { SORT_KEYS } from './sort'

describe('card field list', () => {
  it('has 11 optional fields; the default is aliases and summary', () => {
    expect(CARD_FIELDS).toHaveLength(11)
    expect(DEFAULT_CARD_FIELDS).toEqual(['aliases', 'summary'])
  })

  it('knows its fields', () => {
    expect(isCardField('tags')).toBe(true)
    expect(isCardField('notes')).toBe(false)
  })

  it('normalizes to known fields in card order, once each', () => {
    expect(normalizeCardFields(['tags', 'bogus', 'aliases', 'tags'])).toEqual(['aliases', 'tags'])
  })
})

describe('toggleCardField', () => {
  it('turns a field on and off', () => {
    const on = toggleCardField(DEFAULT_CARD_FIELDS, 'status', true)
    expect(on).toEqual(['aliases', 'summary', 'status'])
    expect(toggleCardField(on, 'aliases', false)).toEqual(['summary', 'status'])
    expect(toggleCardField(on, 'status', true)).toEqual(on)
  })
})

describe('visibleFilter', () => {
  const filter = { tag: 'main', status: 'dead' as const, workId: 'w' }

  it('drops parts on hidden fields', () => {
    expect(visibleFilter(filter, [])).toEqual({ workId: 'w' })
  })

  it('keeps parts on shown fields', () => {
    expect(visibleFilter(filter, ['tags', 'status'])).toEqual(filter)
  })
})

describe('visible sort', () => {
  it('offers first seen only when its field is on', () => {
    expect(visibleSortKeys(SORT_KEYS, [])).not.toContain('firstSeen')
    expect(visibleSortKeys(SORT_KEYS, ['firstSeen'])).toEqual(SORT_KEYS)
  })

  it('falls back to name when first seen is hidden', () => {
    expect(visibleSort('firstSeen', [])).toBe('name')
    expect(visibleSort('firstSeen', ['firstSeen'])).toBe('firstSeen')
    expect(visibleSort('added', [])).toBe('added')
  })
})

describe('listOtherNames', () => {
  const e = createCharacter('u', 'Eddard')
  e.names.push({ value: 'Ned', kind: 'alias' }, { value: 'Эддард', kind: 'main', workId: 'w', editionId: 'x' })

  it('shows aliases only when their field is on', () => {
    expect(listOtherNames(e, 'Eddard', ['aliases'])).toEqual(['Ned', 'Эддард'])
    expect(listOtherNames(e, 'Eddard', [])).toEqual(['Эддард'])
  })
})
