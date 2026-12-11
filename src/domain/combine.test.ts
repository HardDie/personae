import { describe, expect, it } from 'vitest'
import {
  combineEntries,
  earlierFirstSeen,
  foldedEntry,
  mergeConflicts,
  mergeNames,
  moveRelations,
} from './combine'
import { createCharacter } from './entry'
import { createRelation, roleOf } from './relation'
import type { Entry, Work } from './types'
import { createWork } from './work'

const person = (name: string, extra: Partial<Entry> = {}): Entry => ({ ...createCharacter('u', name, 1), id: name, ...extra })
const works: Work[] = [{ ...createWork('u', 'Book 1', 'book', 1), id: 'w1' }, { ...createWork('u', 'Book 2', 'book', 2), id: 'w2' }]

describe('mergeConflicts', () => {
  it('lists only fields where both have different non-empty values', () => {
    const keep = person('Jon', { summary: 'a bastard', gender: 'male', status: 'alive', age: '17', notes: 'A' })
    const drop = person('Stranger', { summary: 'a hooded man', gender: 'unknown', status: 'dead', age: '17', race: 'human', notes: 'B' })
    expect(mergeConflicts(keep, drop)).toEqual(['summary', 'status', 'notes'])
  })

  it('ignores blanks around values', () => {
    expect(mergeConflicts(person('a', { age: '17 ' }), person('b', { age: ' 17' }))).toEqual([])
  })
})

describe('mergeNames', () => {
  it('turns the other names into aliases and copies free edition names', () => {
    const keep = person('Jon', {
      names: [
        { value: 'Jon', kind: 'main' },
        { value: 'Lord Snow', kind: 'alias' },
        { value: 'Джон', kind: 'main', workId: 'w1', editionId: 'e1' },
      ],
    })
    const drop = person('x', {
      names: [
        { value: 'The hooded man', kind: 'main' },
        { value: 'lord snow', kind: 'alias' },
        { value: 'Незнакомец', kind: 'main', workId: 'w1', editionId: 'e1' },
        { value: 'L’inconnu', kind: 'main', workId: 'w1', editionId: 'e2' },
      ],
    })
    expect(mergeNames(keep, drop)).toEqual([
      ...keep.names,
      { value: 'The hooded man', kind: 'alias' },
      { value: 'Незнакомец', kind: 'alias' },
      { value: 'L’inconnu', kind: 'main', workId: 'w1', editionId: 'e2' },
    ])
  })
})

describe('earlierFirstSeen', () => {
  it('prefers the earlier work, then the lower page, then the first one', () => {
    expect(earlierFirstSeen({ workId: 'w2' }, { workId: 'w1' }, works)).toEqual({ workId: 'w1' })
    expect(earlierFirstSeen({ workId: 'w1', place: 'p. 200' }, { workId: 'w1', place: 'p. 12' }, works)?.place).toBe('p. 12')
    expect(earlierFirstSeen({ workId: 'w1', place: 'start' }, { workId: 'w1', place: 'p. 5' }, works)?.place).toBe('p. 5')
    expect(earlierFirstSeen({ workId: 'w1', place: 'p. 5' }, { workId: 'w1', place: 'end' }, works)?.place).toBe('p. 5')
    expect(earlierFirstSeen(undefined, { workId: 'w2' }, works)).toEqual({ workId: 'w2' })
    expect(earlierFirstSeen(undefined, undefined, works)).toBeUndefined()
  })
})

describe('combineEntries', () => {
  const keep = person('Jon', {
    kind: 'character',
    summary: 'a bastard',
    notes: 'Keep notes',
    appearance: 'dark hair',
    tags: ['Main'],
    workIds: ['w2'],
    workNotes: { w2: 'Lord Commander' },
    log: [{ id: 'n2', text: 'later', createdAt: 20 }],
    firstSeen: { workId: 'w2' },
  })
  const drop = person('Stranger', {
    kind: 'term',
    summary: 'a hooded man',
    notes: 'Drop notes',
    appearance: '',
    occupation: 'ranger',
    status: 'dead',
    tags: ['main', 'mystery'],
    workIds: ['w1', 'w2'],
    workNotes: { w1: 'a hooded man', w2: 'on the Wall' },
    log: [{ id: 'n1', text: 'earlier', createdAt: 10 }],
    firstSeen: { workId: 'w1', place: 'p. 3' },
  })

  it('keeps the survivor on conflicts by default and fills the rest', () => {
    const out = combineEntries(keep, drop, works, {}, 99)
    expect(out).toMatchObject({
      id: 'Jon',
      kind: 'character',
      summary: 'a bastard',
      notes: 'Keep notes',
      appearance: 'dark hair',
      occupation: 'ranger',
      status: 'dead',
      gender: 'unknown',
      tags: ['Main', 'mystery'],
      workIds: ['w2', 'w1'],
      workNotes: { w1: 'a hooded man', w2: 'Lord Commander\n\non the Wall' },
      firstSeen: { workId: 'w1', place: 'p. 3' },
      updatedAt: 99,
    })
    expect(out.log.map((n) => n.id)).toEqual(['n1', 'n2'])
    expect(out.names.map((n) => n.value)).toEqual(['Jon', 'Stranger'])
  })

  it('follows the choices; "both" joins long text only', () => {
    const out = combineEntries(keep, drop, works, { summary: 'drop', notes: 'both' })
    expect(out.summary).toBe('a hooded man')
    expect(out.notes).toBe('Keep notes\n\nDrop notes')
    expect(combineEntries(keep, drop, works, { summary: 'both' }).summary).toBe('a bastard')
  })
})

describe('moveRelations', () => {
  const rel = (me: string, other: string, type: string, id: string) => ({ ...createRelation('u', me, other, { type }, 1), id })

  it('moves the drop’s relations, drops ones between the two and repeats', () => {
    const relations = [
      rel('Stranger', 'Arya', 'sibling', 'r1'), // moves
      rel('Stranger', 'Jon', 'friend', 'r2'), // between the two: deleted
      rel('Jon', 'Ned', 'parent', 'r3'), // the keep's own
      rel('Stranger', 'Ned', 'parent', 'r4'), // repeats r3: deleted
      { ...rel('Stranger', 'Sam', 'friend', 'r5'), deletedAt: 1 }, // already deleted: untouched
      rel('Arya', 'Ned', 'parent', 'r6'), // not involved
    ]
    const out = moveRelations(relations, 'Jon', 'Stranger', 50)
    const byId = new Map(out.map((r) => [r.id, r]))
    expect([...byId.keys()].sort()).toEqual(['r1', 'r2', 'r4'])
    expect(byId.get('r1')).toMatchObject({ toId: 'Jon', fromId: 'Arya', updatedAt: 50 })
    expect(byId.get('r1')!.deletedAt).toBeUndefined()
    expect(roleOf(byId.get('r1')!, 'Jon')).toEqual({ type: 'sibling' })
    expect(byId.get('r2')!.deletedAt).toBe(50)
    expect(byId.get('r4')!.deletedAt).toBe(50)
  })

  it('removes the second of two drop relations that become the same', () => {
    const relations = [rel('Stranger', 'Arya', 'sibling', 'a'), rel('Arya', 'Stranger', 'sibling', 'b')]
    const out = moveRelations(relations, 'Jon', 'Stranger', 5)
    expect(out.filter((r) => !r.deletedAt).map((r) => r.id)).toEqual(['a'])
  })
})

describe('foldedEntry', () => {
  it('deletes and marks the drop', () => {
    expect(foldedEntry(person('x'), 'Jon', 7)).toMatchObject({ deletedAt: 7, updatedAt: 7, mergedIntoId: 'Jon' })
  })
})
