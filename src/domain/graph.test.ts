import { describe, expect, it } from 'vitest'
import { createCharacter, createEntry, mainName } from './entry'
import { groupsIn, hasNeighbours, localGraph } from './graph'
import { createRelation } from './relation'
import { GROUP_ORDER, groupOrderFor } from './relationTypes'
import type { Entry, Relation } from './types'

const person = (name: string) => createCharacter('u', name)
/** `other` is `type` of `me`: rel(arya, catelyn, 'parent') = Catelyn is Arya's parent. */
const rel = (me: Entry, other: Entry, type: string): Relation => createRelation('u', me.id, other.id, { type })
const nameOf = (e: Entry) => mainName(e)

const arya = person('Arya')
const catelyn = person('Catelyn')
const ned = person('Ned')
const hoster = person('Hoster')
const gendry = person('Gendry')
const winterfell = createEntry('place', 'u', 'Winterfell')
const all = [arya, catelyn, ned, hoster, gendry, winterfell]
const relations = [
  rel(arya, winterfell, 'home-of'),
  rel(arya, gendry, 'friend'),
  rel(arya, ned, 'parent'),
  rel(arya, catelyn, 'parent'),
  rel(catelyn, ned, 'spouse'),
  rel(catelyn, hoster, 'parent'),
]

const names = (g: ReturnType<typeof localGraph>) => g.nodes.map((n) => nameOf(n.entry))

describe('localGraph', () => {
  it('has the centre, its neighbours, and links among them', () => {
    const g = localGraph(arya.id, relations, all, nameOf)
    expect(g.nodes[0]).toMatchObject({ entry: arya, centre: true })
    // Hoster is Catelyn's father: two steps from Arya, so not drawn.
    expect(names(g)).not.toContain('Hoster')
    // Catelyn–Ned is drawn too.
    expect(g.edges).toHaveLength(5)
    expect(hasNeighbours(g)).toBe(true)
  })

  it('orders neighbours by group, then name; links first on a place', () => {
    expect(names(localGraph(arya.id, relations, all, nameOf))).toEqual(['Arya', 'Catelyn', 'Ned', 'Gendry', 'Winterfell'])
    const place = localGraph(winterfell.id, relations, all, nameOf, groupOrderFor('place'))
    expect(names(place)).toEqual(['Winterfell', 'Arya'])
  })

  it('words describe the far end, seen from the centre', () => {
    const g = localGraph(arya.id, relations, all, nameOf)
    const edgeTo = (e: Entry) => g.edges.find((x) => x.farId === e.id)!
    expect(edgeTo(catelyn)).toMatchObject({ nearId: arya.id, role: { type: 'parent' }, group: 'family' })
    expect(edgeTo(gendry)).toMatchObject({ role: { type: 'friend' }, group: 'friendly' })
    // A link reads from the centre too: Winterfell is the home of Arya.
    expect(edgeTo(winterfell)).toMatchObject({ role: { type: 'home-of' }, group: 'link' })
    // Between two neighbours the record's `toId` is the near end: Ned is Catelyn's spouse.
    expect(g.edges.find((x) => x.relation.type === 'spouse')).toMatchObject({ nearId: catelyn.id, farId: ned.id })
  })

  it('skips deleted entries, deleted relations and relations to deleted entries', () => {
    const cut = relations.map((r) => (r.fromId === gendry.id ? { ...r, deletedAt: 1 } : r))
    const g = localGraph(arya.id, cut, all.map((e) => (e === ned ? { ...e, deletedAt: 1 } : e)), nameOf)
    expect(names(g)).toEqual(['Arya', 'Catelyn', 'Winterfell'])
    expect(g.edges.every((e) => e.farId !== ned.id && e.nearId !== ned.id)).toBe(true)
  })

  it('is empty for a missing or deleted centre; alone without relations', () => {
    expect(localGraph('nope', relations, all, nameOf).nodes).toEqual([])
    expect(localGraph(arya.id, relations, [{ ...arya, deletedAt: 1 }], nameOf).nodes).toEqual([])
    const alone = localGraph(hoster.id, [], all, nameOf)
    expect(alone.nodes).toHaveLength(1)
    expect(hasNeighbours(alone)).toBe(false)
  })

  it('ignores a relation of an entry to itself', () => {
    expect(localGraph(arya.id, [rel(arya, arya, 'friend')], all, nameOf).edges).toEqual([])
  })
})

describe('groupsIn', () => {
  it('lists the groups drawn, in the given order', () => {
    const g = localGraph(arya.id, relations, all, nameOf)
    expect(groupsIn(g.edges, GROUP_ORDER)).toEqual(['family', 'friendly', 'link'])
    expect(groupsIn([], GROUP_ORDER)).toEqual([])
  })
})
