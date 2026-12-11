import { describe, expect, it } from 'vitest'
import { createEntry, mainName } from './entry'
import { KINDS } from './kinds'
import { createRelation } from './relation'
import type { Entry, Relation } from './types'
import { kindsIn, linesOf, neighbourhood, relationGroup, toggled, universeGraph } from './universeGraph'

const book1 = 'w1'
const book2 = 'w2'
const person = (name: string, works = [book1]) => createEntry('character', 'u', name, 1, works)
/** `other` is `type` of `me`: rel(arya, catelyn, 'parent') = Catelyn is Arya's parent. */
const rel = (me: Entry, other: Entry, type: string): Relation => createRelation('u', me.id, other.id, { type })
const nameOf = (e: Entry) => mainName(e)

const arya = person('Arya')
const catelyn = person('Catelyn')
const ned = person('Ned', [book1, book2])
const jon = person('Jon', [book2])
const hodor = person('Hodor')
const winterfell = createEntry('place', 'u', 'Winterfell', 1, [book1])
const all = [winterfell, ned, jon, hodor, catelyn, arya]
const relations = [
  rel(arya, catelyn, 'parent'),
  rel(arya, ned, 'parent'),
  rel(catelyn, ned, 'spouse'),
  rel(jon, ned, 'parent'),
  rel(arya, winterfell, 'home-of'),
  rel(arya, jon, 'friend'),
]

const names = (g: ReturnType<typeof universeGraph>) => g.nodes.map((n) => nameOf(n.entry))

describe('universeGraph', () => {
  it('draws every entry of the series by name, with or without relations', () => {
    const g = universeGraph(all, relations, nameOf)
    expect(names(g)).toEqual(['Arya', 'Catelyn', 'Hodor', 'Jon', 'Ned', 'Winterfell'])
    expect(g.edges).toHaveLength(6)
    const degree = Object.fromEntries(g.nodes.map((n) => [nameOf(n.entry), n.degree]))
    expect(degree).toEqual({ Arya: 4, Catelyn: 2, Hodor: 0, Jon: 2, Ned: 3, Winterfell: 1 })
  })

  it('one book: only entries that appear in it, and lines among them', () => {
    const g = universeGraph(all, relations, nameOf, { workId: book2 })
    expect(names(g)).toEqual(['Jon', 'Ned'])
    expect(g.edges.map((e) => e.relation.type)).toEqual(['parent'])
  })

  it('hidden kinds drop entries and their lines; hidden groups drop lines only', () => {
    const noPlaces = universeGraph(all, relations, nameOf, { hiddenKinds: ['place'] })
    expect(names(noPlaces)).not.toContain('Winterfell')
    expect(noPlaces.edges.some((e) => e.group === 'link')).toBe(false)
    const noFamily = universeGraph(all, relations, nameOf, { hiddenGroups: ['family'] })
    expect(names(noFamily)).toContain('Catelyn')
    expect(noFamily.edges.map((e) => e.group).sort()).toEqual(['friendly', 'link'])
    expect(noFamily.nodes.find((n) => n.entry.id === catelyn.id)?.degree).toBe(0)
  })

  it('skips deleted entries, deleted relations and relations to self', () => {
    const gone = { ...hodor, deletedAt: 2 }
    const cut = [...relations.map((r) => (r.type === 'friend' ? { ...r, deletedAt: 2 } : r)), rel(ned, ned, 'friend'), rel(gone, arya, 'friend')]
    const g = universeGraph(all.map((e) => (e.id === hodor.id ? gone : e)), cut, nameOf)
    expect(names(g)).not.toContain('Hodor')
    expect(g.edges).toHaveLength(5)
  })

  it('is the same for the same data in any order', () => {
    const a = universeGraph(all, relations, nameOf)
    const b = universeGraph([...all].reverse(), [...relations].reverse(), nameOf)
    expect(names(b)).toEqual(names(a))
  })
})

describe('graph helpers', () => {
  const g = universeGraph(all, relations, nameOf)

  it('a relation has one group from either end', () => {
    expect(relationGroup(relations[0])).toBe('family')
    expect(relationGroup(relations[4])).toBe('link')
  })

  it('the neighbourhood is the node and the nodes joined to it', () => {
    expect([...neighbourhood(g, catelyn.id)].sort()).toEqual([arya.id, catelyn.id, ned.id].sort())
    expect([...neighbourhood(g, hodor.id)]).toEqual([hodor.id])
  })

  it("a node's lines read from it, as on its card", () => {
    const lines = linesOf(g, catelyn.id)
    // Arya is Catelyn's child; Ned is her spouse.
    expect(lines.find((l) => l.farId === arya.id)?.role.type).toBe('child')
    expect(lines.find((l) => l.farId === ned.id)?.role.type).toBe('spouse')
    expect(linesOf(g, arya.id).find((l) => l.farId === catelyn.id)?.role.type).toBe('parent')
  })

  it('kinds in tab order; toggles add and remove', () => {
    expect(kindsIn(all, KINDS)).toEqual(['character', 'place'])
    expect(toggled(['place'], 'item')).toEqual(['place', 'item'])
    expect(toggled(['place', 'item'], 'place')).toEqual(['item'])
  })
})
