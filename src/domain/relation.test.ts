import { describe, expect, it } from 'vitest'
import { createCharacter, createEntry } from './entry'
import {
  capitalize,
  cleanRole,
  createRelation,
  customRoleSuggestions,
  customWordSuggestions,
  findDuplicate,
  isCompleteRole,
  otherEnd,
  relationsOf,
  roleOf,
  relationScope,
  type Role,
  splitMembers,
  withRole,
} from './relation'
import { groupOrderFor } from './relationTypes'
import { mainName } from './entry'
import type { Entry, Work } from './types'
import { en } from '../i18n/en'
import { roleWord } from '../i18n/words'

/** Chip words in English, as the UI passes them. */
const wordOf = (role: Role, other: Pick<Entry, 'gender'>) => roleWord(en.relationWords, role, other.gender, 'related')

const person = (name: string, gender: Entry['gender'] = 'unknown'): Entry => ({ ...createCharacter('u', name), gender })
const catelyn = person('Catelyn', 'female')
const arya = person('Arya', 'female')
const ned = person('Ned', 'male')

describe('createRelation / roleOf', () => {
  it('stores "other is <type> of me" and reads back from both ends', () => {
    // On Arya's card: Catelyn is her parent.
    const r = createRelation('u', arya.id, catelyn.id, { type: 'parent' }, 5)
    expect(r).toMatchObject({ universeId: 'u', fromId: catelyn.id, toId: arya.id, type: 'parent', note: '', createdAt: 5, updatedAt: 5 })
    expect(r).not.toHaveProperty('label')
    expect(roleOf(r, arya.id)).toEqual({ type: 'parent' })
    expect(roleOf(r, catelyn.id)).toEqual({ type: 'child' })
    expect(otherEnd(r, arya.id)).toBe(catelyn.id)
    expect(otherEnd(r, catelyn.id)).toBe(arya.id)
  })

  it('symmetric types read the same from both ends', () => {
    const r = createRelation('u', arya.id, ned.id, { type: 'friend' })
    expect(roleOf(r, arya.id)).toEqual({ type: 'friend' })
    expect(roleOf(r, ned.id)).toEqual({ type: 'friend' })
  })

  it('custom types keep both words, or one word both ways', () => {
    const r = createRelation('u', catelyn.id, arya.id, { type: 'custom', label: ' sworn sword ', inverseLabel: 'liege' })
    expect(r).toMatchObject({ fromId: arya.id, label: 'sworn sword', inverseLabel: 'liege' })
    expect(roleOf(r, catelyn.id)).toEqual({ type: 'custom', label: 'sworn sword', inverseLabel: 'liege' })
    expect(roleOf(r, arya.id)).toEqual({ type: 'custom', label: 'liege', inverseLabel: 'sworn sword' })

    const same = createRelation('u', catelyn.id, arya.id, { type: 'custom', label: 'pen pal', inverseLabel: 'Pen pal' })
    expect(same.inverseLabel).toBe('')
    expect(roleOf(same, arya.id)).toEqual({ type: 'custom', label: 'pen pal', inverseLabel: '' })
  })

  it('unknown types from a newer app keep their id', () => {
    const r = { ...createRelation('u', arya.id, ned.id, { type: 'friend' }), type: 'pen-pal' }
    expect(roleOf(r, arya.id).type).toBe('pen-pal')
    expect(roleOf(r, ned.id).type).toBe('pen-pal')
    expect(wordOf({ type: 'pen-pal' }, ned)).toBe('related')
  })
})

describe('withRole', () => {
  it('re-orients the record and keeps id, note and scope', () => {
    const r = { ...createRelation('u', arya.id, ned.id, { type: 'parent' }), note: 'n', fromWorkId: 'w' }
    // On Ned's card: Arya is now his ward.
    const next = withRole(r, ned.id, arya.id, { type: 'ward', label: 'x' })
    expect(next).toMatchObject({ id: r.id, fromId: arya.id, toId: ned.id, type: 'ward', note: 'n', fromWorkId: 'w' })
    expect(next).not.toHaveProperty('label')
  })
})

describe('cleanRole / isCompleteRole', () => {
  it('needs a word only for custom roles', () => {
    expect(isCompleteRole({ type: 'friend' })).toBe(true)
    expect(isCompleteRole({ type: 'custom', label: '  ' })).toBe(false)
    expect(cleanRole({ type: 'friend', label: 'x' })).toEqual({ type: 'friend' })
  })
})

describe('roleWord', () => {
  it('genders by the other end', () => {
    expect(wordOf({ type: 'parent' }, catelyn)).toBe('mother')
    expect(wordOf({ type: 'child' }, ned)).toBe('son')
    expect(wordOf({ type: 'sibling' }, person('X'))).toBe('sibling')
    expect(wordOf({ type: 'custom', label: 'liege' }, ned)).toBe('liege')
  })
})

describe('findDuplicate', () => {
  it('matches the same fact from either end, ignores deleted ones', () => {
    const r = createRelation('u', arya.id, catelyn.id, { type: 'parent' })
    expect(findDuplicate([r], arya.id, catelyn.id, { type: 'parent' })).toBe(r)
    expect(findDuplicate([r], catelyn.id, arya.id, { type: 'child' })).toBe(r)
    expect(findDuplicate([r], arya.id, catelyn.id, { type: 'friend' })).toBeUndefined()
    expect(findDuplicate([r], arya.id, ned.id, { type: 'parent' })).toBeUndefined()
    expect(findDuplicate([{ ...r, deletedAt: 1 }], arya.id, catelyn.id, { type: 'parent' })).toBeUndefined()
  })

  it('matches symmetric and custom roles from either end', () => {
    const s = createRelation('u', arya.id, ned.id, { type: 'sibling' })
    expect(findDuplicate([s], ned.id, arya.id, { type: 'sibling' })).toBe(s)
    const c = createRelation('u', arya.id, ned.id, { type: 'custom', label: 'Liege', inverseLabel: 'vassal' })
    expect(findDuplicate([c], ned.id, arya.id, { type: 'custom', label: 'vassal', inverseLabel: 'liege' })).toBe(c)
    expect(findDuplicate([c], arya.id, ned.id, { type: 'custom', label: 'liege' })).toBeUndefined()
  })
})

describe('relationsOf', () => {
  it('lists live relations with live other ends, family first, then by name', () => {
    const gone = { ...person('Ghost'), deletedAt: 1 }
    const rels = [
      createRelation('u', arya.id, ned.id, { type: 'friend' }),
      createRelation('u', arya.id, catelyn.id, { type: 'parent' }),
      createRelation('u', arya.id, ned.id, { type: 'parent' }),
      createRelation('u', arya.id, gone.id, { type: 'enemy' }),
      { ...createRelation('u', arya.id, ned.id, { type: 'rival' }), deletedAt: 2 },
      createRelation('u', ned.id, catelyn.id, { type: 'spouse' }),
    ]
    const views = relationsOf(arya.id, rels, [arya, ned, catelyn, gone], mainName, wordOf)
    expect(views.map((v) => `${v.word} ${mainName(v.other)}`)).toEqual(['mother Catelyn', 'father Ned', 'friend Ned'])
    expect(views[0].group).toBe('family')
    expect(relationsOf(catelyn.id, rels, [arya, ned, catelyn], mainName, wordOf).map((v) => v.word)).toEqual(['daughter', 'husband'])
  })
})

describe('links', () => {
  const stark = createEntry('group', 'u', 'House Stark')
  const winterfell = createEntry('place', 'u', 'Winterfell')
  const north = createEntry('place', 'u', 'The North')
  const ice = createEntry('item', 'u', 'Ice')
  // On each card the picker stores the reverse role of the button tapped.
  const member = createRelation('u', arya.id, stark.id, { type: 'has-member' })
  const home = createRelation('u', arya.id, winterfell.id, { type: 'home-of' })
  const owns = createRelation('u', ice.id, ned.id, { type: 'owns' })
  const inside = createRelation('u', north.id, winterfell.id, { type: 'located-in' })
  const parent = createRelation('u', arya.id, ned.id, { type: 'parent' })
  const all = [arya, ned, stark, winterfell, north, ice]
  const rels = [member, home, owns, inside, parent]
  const words = (id: string, order?: Parameters<typeof relationsOf>[5]) =>
    relationsOf(id, rels, all, mainName, wordOf, order).map((v) => `${v.word} ${mainName(v.other)}`)

  it('read "from is <type> of to" like every relation', () => {
    expect(member).toMatchObject({ fromId: stark.id, toId: arya.id, type: 'has-member' })
    expect(roleOf(member, stark.id)).toEqual({ type: 'member-of' })
    expect(owns).toMatchObject({ fromId: ned.id, toId: ice.id, type: 'owns' })
  })

  it('read from the card side on both ends, never gendered', () => {
    expect(words(arya.id)).toEqual(['father Ned', 'member of House Stark', 'lives in Winterfell'])
    expect(words(stark.id)).toEqual(['has member Arya'])
    expect(words(winterfell.id, groupOrderFor('place'))).toEqual(['home of Arya', 'located in The North'])
    expect(words(north.id)).toEqual(['contains Winterfell'])
    expect(words(ice.id)).toEqual(['owned by Ned'])
    expect(words(ned.id)).toEqual(['daughter Arya', 'owns Ice'])
  })

  it('come first with the place order', () => {
    const more = [...rels, createRelation('u', winterfell.id, ned.id, { type: 'friend' })]
    expect(relationsOf(winterfell.id, more, all, mainName, wordOf, groupOrderFor('place')).map((v) => v.group)).toEqual(['link', 'link', 'friendly'])
  })

  it('split a group card into members and the rest', () => {
    const enemy = createRelation('u', stark.id, ned.id, { type: 'enemy' })
    const { members, rest } = splitMembers(relationsOf(stark.id, [...rels, enemy], all, mainName, wordOf))
    expect(members.map((v) => mainName(v.other))).toEqual(['Arya'])
    expect(rest.map((v) => v.word)).toEqual(['enemy'])
  })
})

describe('relationScope', () => {
  const work = (id: string, title: string, deletedAt?: number): Work =>
    ({ id, universeId: 'u', type: 'book', title, editionIds: [], status: 'new', log: [], createdAt: 0, updatedAt: 0, deletedAt })
  const works = [work('a', 'Book 1'), work('b', 'Book 3'), work('x', 'Gone', 1)]

  it('describes the work range', () => {
    expect(relationScope({}, works)).toEqual({ kind: 'none' })
    expect(relationScope({ fromWorkId: 'a', untilWorkId: 'b' }, works)).toEqual({ kind: 'range', from: 'Book 1', until: 'Book 3' })
    expect(relationScope({ fromWorkId: 'a', untilWorkId: 'a' }, works)).toEqual({ kind: 'one', title: 'Book 1' })
    expect(relationScope({ fromWorkId: 'b' }, works)).toEqual({ kind: 'from', title: 'Book 3' })
    expect(relationScope({ untilWorkId: 'a' }, works)).toEqual({ kind: 'until', title: 'Book 1' })
    expect(relationScope({ fromWorkId: 'x', untilWorkId: 'a' }, works)).toEqual({ kind: 'until', title: 'Book 1' })
  })
})

describe('customWordSuggestions', () => {
  it('collects custom words of live relations', () => {
    const c = createRelation('u', arya.id, ned.id, { type: 'custom', label: 'liege', inverseLabel: 'sworn sword' })
    const d = { ...createRelation('u', arya.id, ned.id, { type: 'custom', label: 'old' }), deletedAt: 1 }
    const f = createRelation('u', arya.id, ned.id, { type: 'friend' })
    expect(customWordSuggestions([c, d, f])).toEqual(['liege', 'sworn sword'])
  })
})

describe('customRoleSuggestions', () => {
  const custom = (label: string, inverseLabel = '', updatedAt = 1) => ({
    ...createRelation('u', arya.id, ned.id, { type: 'custom', label, inverseLabel }),
    updatedAt,
  })

  it('offers each custom pair both ways, newest first', () => {
    const old = custom('rival', '', 1)
    const recent = custom('liege', 'sworn sword', 2)
    expect(customRoleSuggestions([old, recent])).toEqual([
      { type: 'custom', label: 'liege', inverseLabel: 'sworn sword' },
      { type: 'custom', label: 'sworn sword', inverseLabel: 'liege' },
      { type: 'custom', label: 'rival', inverseLabel: '' },
    ])
  })

  it('skips deleted, built-in, empty and repeated types', () => {
    const a = custom('liege', 'sworn sword', 3)
    const sameOtherWay = custom('Sworn sword', 'Liege', 2)
    const deleted = { ...custom('old'), deletedAt: 1 }
    const empty = custom('  ')
    const friend = createRelation('u', arya.id, ned.id, { type: 'friend' })
    expect(customRoleSuggestions([a, sameOtherWay, deleted, empty, friend]).map((r) => r.label)).toEqual(['liege', 'sworn sword'])
  })
})

describe('capitalize', () => {
  it('upper-cases the first letter', () => {
    expect(capitalize('mother')).toBe('Mother')
    expect(capitalize('')).toBe('')
  })
})
