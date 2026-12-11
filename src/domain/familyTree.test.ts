import { describe, expect, it } from 'vitest'
import { createCharacter, createEntry, mainName } from './entry'
import { familyTree, hasKinship, type FamilyTree } from './familyTree'
import { createRelation } from './relation'
import type { Entry, Relation } from './types'

const person = (name: string) => createCharacter('u', name)
/** `other` is `type` of `me`. */
const rel = (me: Entry, other: Entry, type: string): Relation => createRelation('u', me.id, other.id, { type })

// Three generations of Starks and Tullys, plus a great-grandparent and a great-grandchild.
const rickard = person('Rickard')
const hoster = person('Hoster')
const ned = person('Ned')
const catelyn = person('Catelyn')
const benjen = person('Benjen')
const lysa = person('Lysa')
const robb = person('Robb')
const arya = person('Arya')
const talisa = person('Talisa')
const ned2 = person('Little Ned')
const edwyle = person('Edwyle')
const baby = person('Baby')
const jon = person('Jon')
const winterfell = createEntry('place', 'u', 'Winterfell')

const people = [rickard, hoster, ned, catelyn, benjen, lysa, robb, arya, talisa, ned2, edwyle, baby, jon, winterfell]
const relations = [
  rel(ned, rickard, 'parent'),
  rel(rickard, edwyle, 'parent'),
  rel(catelyn, hoster, 'parent'),
  rel(ned, catelyn, 'spouse'),
  rel(ned, benjen, 'sibling'),
  rel(catelyn, lysa, 'sibling'),
  rel(robb, ned, 'parent'),
  rel(robb, catelyn, 'parent'),
  rel(arya, ned, 'parent'),
  rel(arya, catelyn, 'parent'),
  rel(robb, talisa, 'spouse'),
  rel(robb, ned2, 'child'),
  rel(ned2, baby, 'child'),
  rel(arya, jon, 'cousin'),
  rel(ned, winterfell, 'home-of'),
]
const nameOf = (e: Entry) => mainName(e)

/** Rows of names, top to bottom, left to right. */
function rows(tree: FamilyTree): Record<number, string[]> {
  const out: Record<number, string[]> = {}
  for (const n of [...tree.nodes].sort((a, b) => a.x - b.x)) (out[n.generation] ??= []).push(nameOf(n.entry))
  return out
}

const at = (tree: FamilyTree, e: Entry) => tree.nodes.find((n) => n.entry.id === e.id)!

describe('familyTree', () => {
  const tree = familyTree(robb.id, relations, people, nameOf)

  it('places two generations up and down; characters only', () => {
    expect(rows(tree)).toEqual({
      // A couple sorts by name; each one's siblings go to the outer side.
      [-2]: ['Hoster', 'Rickard'],
      [-1]: ['Lysa', 'Catelyn', 'Ned', 'Benjen'],
      0: ['Arya', 'Robb', 'Talisa'],
      1: ['Little Ned'],
      2: ['Baby'],
    })
    // Edwyle is three generations up; Winterfell is a place; Jon is no kin of Robb.
    expect(tree.nodes.map((n) => nameOf(n.entry))).not.toContain('Edwyle')
  })

  it('puts the centre at x 0 and spouses side by side', () => {
    expect(at(tree, robb)).toMatchObject({ generation: 0, x: 0 })
    expect(Math.abs(at(tree, robb).x - at(tree, talisa).x)).toBe(1)
    expect(Math.abs(at(tree, ned).x - at(tree, catelyn).x)).toBe(1)
  })

  it('keeps one slot between people of a row', () => {
    for (const g of [-2, -1, 0, 1, 2]) {
      const xs = tree.nodes.filter((n) => n.generation === g).map((n) => n.x).sort((a, b) => a - b)
      for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeGreaterThanOrEqual(1)
    }
  })

  it('sets children under their parents', () => {
    // Little Ned is Robb's son: under Robb; Baby under Little Ned.
    expect(at(tree, ned2).x).toBe(at(tree, robb).x)
    expect(at(tree, baby).x).toBe(at(tree, ned2).x)
    // Grandparents sit over their own child.
    expect(at(tree, rickard).x).toBe(at(tree, ned).x)
    expect(at(tree, hoster).x).toBe(at(tree, catelyn).x)
  })

  it('draws parent, spouse and sibling lines', () => {
    const lines = tree.edges.map((e) => e.line)
    expect(lines.filter((l) => l === 'parent')).toHaveLength(8)
    expect(lines.filter((l) => l === 'spouse')).toHaveLength(2)
    expect(lines.filter((l) => l === 'sibling')).toHaveLength(2)
  })

  it('adds other family of the centre at its generation', () => {
    const aryaTree = familyTree(arya.id, relations, people, nameOf)
    expect(at(aryaTree, jon)).toMatchObject({ generation: 0 })
    expect(at(aryaTree, jon).x).toBeLessThan(0)
  })

  it('skips deleted people and deleted relations', () => {
    const cut = relations.map((r) => (r.toId === robb.id && r.fromId === talisa.id ? { ...r, deletedAt: 1 } : r))
    const t = familyTree(robb.id, cut, people.map((p) => (p === catelyn ? { ...p, deletedAt: 1 } : p)), nameOf)
    const names = t.nodes.map((n) => nameOf(n.entry))
    expect(names).not.toContain('Catelyn')
    expect(names).not.toContain('Hoster')
    expect(names).not.toContain('Talisa')
  })

  it('is empty for a place or a missing centre', () => {
    expect(familyTree(winterfell.id, relations, people, nameOf).nodes).toEqual([])
    expect(familyTree('nope', relations, people, nameOf).nodes).toEqual([])
  })
})

describe('hasKinship', () => {
  it('needs a family relation to another live character', () => {
    expect(hasKinship(robb.id, relations, people)).toBe(true)
    expect(hasKinship(winterfell.id, relations, people)).toBe(false)
    const friends = [rel(jon, arya, 'friend'), rel(jon, winterfell, 'home-of')]
    expect(hasKinship(jon.id, friends, people)).toBe(false)
    expect(hasKinship(talisa.id, relations, people.filter((p) => p !== robb))).toBe(false)
  })
})
