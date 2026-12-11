// The family tree of one character: generations and order in each row. ADR 017.
import { otherEnd, roleOf } from './relation'
import { relationType } from './relationTypes'
import type { Entry, Id, Relation } from './types'

/** Generations shown above and below the centre. */
export const TREE_REACH = 2

/** Generation of the other end, relative to me, by what it is to me. */
const GENERATION: Record<string, number> = {
  parent: -1,
  child: 1,
  sibling: 0,
  spouse: 0,
  grandparent: -2,
  grandchild: 2,
  'parent-sibling': -1,
  'sibling-child': 1,
  cousin: 0,
  'step-parent': -1,
  'step-child': 1,
  'parent-in-law': -1,
  'child-in-law': 1,
  'sibling-in-law': 0,
}

/** How a line is drawn: parent above child, spouses and siblings in one row, the rest thin. */
export type TreeLine = 'parent' | 'spouse' | 'sibling' | 'other'

export interface TreeNode {
  entry: Entry
  /** -2 grandparents … 0 the centre's row … 2 grandchildren. */
  generation: number
  /** Position in the row in slots; the centre is at 0; one slot per person. */
  x: number
}

export interface TreeEdge {
  relation: Relation
  line: TreeLine
}

export interface FamilyTree {
  nodes: TreeNode[]
  edges: TreeEdge[]
}

interface Kin {
  id: Id
  /** What the other end is to me: `parent`, `spouse`, … */
  role: string
}

function isLiveCharacter(e: Entry | undefined): e is Entry {
  return !!e && !e.deletedAt && e.kind === 'character'
}

function isKinship(r: Relation): boolean {
  return !r.deletedAt && r.fromId !== r.toId && relationType(r.type)?.group === 'family'
}

/** Live family relations between live characters, by entry. */
function kinIndex(relations: Relation[], people: Map<Id, Entry>): { kin: Map<Id, Kin[]>; links: Relation[] } {
  const links = relations.filter((r) => isKinship(r) && people.has(r.fromId) && people.has(r.toId))
  const kin = new Map<Id, Kin[]>()
  for (const r of links) {
    for (const me of [r.fromId, r.toId]) {
      const list = kin.get(me) ?? []
      list.push({ id: otherEnd(r, me), role: roleOf(r, me).type })
      kin.set(me, list)
    }
  }
  return { kin, links }
}

function peopleOf(entries: Entry[]): Map<Id, Entry> {
  return new Map(entries.filter(isLiveCharacter).map((e) => [e.id, e]))
}

/** True when a live character has a family relation to another live character. */
export function hasKinship(id: Id, relations: Relation[], entries: Entry[]): boolean {
  const people = peopleOf(entries)
  if (!people.has(id)) return false
  return relations.some((r) => isKinship(r) && (r.fromId === id || r.toId === id) && people.has(r.fromId) && people.has(r.toId))
}

/**
 * Who is in the tree, by generation.
 * 1. The centre; its ancestors and descendants up to `TREE_REACH` generations.
 * 2. Children of ancestors: siblings, aunts and uncles without a stored sibling link.
 * 3. Spouses and siblings of each of them.
 * 4. Other family of the centre (aunts, cousins, in-laws) at their generation.
 */
function members(centreId: Id, kin: Map<Id, Kin[]>): Map<Id, number> {
  const gen = new Map<Id, number>([[centreId, 0]])
  const inRange = (g: number) => Math.abs(g) <= TREE_REACH
  const lineage = [centreId]
  // Up and down the line: parents of ancestors, children of descendants.
  for (const direction of [-1, 1]) {
    let frontier = [centreId]
    while (frontier.length) {
      const next: Id[] = []
      for (const me of frontier) {
        for (const k of kin.get(me) ?? []) {
          const step = GENERATION[k.role]
          const lineal = ['parent', 'child', 'grandparent', 'grandchild'].includes(k.role)
          const g = gen.get(me)! + step
          if (!lineal || Math.sign(step) !== direction || !inRange(g) || gen.has(k.id)) continue
          gen.set(k.id, g)
          lineage.push(k.id)
          next.push(k.id)
        }
      }
      frontier = next
    }
  }
  for (const me of [...lineage]) {
    if (gen.get(me)! >= 0) continue
    for (const k of kin.get(me) ?? []) {
      if (k.role === 'child' && !gen.has(k.id)) {
        gen.set(k.id, gen.get(me)! + 1)
        lineage.push(k.id)
      }
    }
  }
  for (const me of lineage) {
    for (const k of kin.get(me) ?? []) {
      if ((k.role === 'spouse' || k.role === 'sibling') && !gen.has(k.id)) gen.set(k.id, gen.get(me)!)
    }
  }
  for (const k of kin.get(centreId) ?? []) {
    const g = GENERATION[k.role]
    if (g !== undefined && inRange(g) && !gen.has(k.id)) gen.set(k.id, g)
  }
  return gen
}

function lineOf(r: Relation, gen: Map<Id, number>): TreeLine {
  const role = r.type
  if ((role === 'parent' || role === 'child') && Math.abs(gen.get(r.fromId)! - gen.get(r.toId)!) === 1) return 'parent'
  if (role === 'spouse') return 'spouse'
  if (role === 'sibling') return 'sibling'
  return 'other'
}

/**
 * Orders one row. People joined by `spouse` form a unit and stay side by side.
 * Units sort by `ref` (wished position), then by name; units without a `ref` go last.
 * Returns x per person: units keep one slot apart and sit near their `ref`.
 * With `pack`, `ref` only orders the row and people sit one slot apart.
 */
function placeRow(
  ids: Id[],
  ref: Map<Id, number>,
  spouses: Map<Id, Id[]>,
  nameOf: (id: Id) => string,
  pack = false,
): Map<Id, number> {
  const seen = new Set<Id>()
  const units: { ids: Id[]; ref?: number }[] = []
  const rowSet = new Set(ids)
  for (const id of [...ids].sort((a, b) => nameOf(a).localeCompare(nameOf(b)))) {
    if (seen.has(id)) continue
    const unit: Id[] = []
    const stack = [id]
    while (stack.length) {
      const x = stack.pop()!
      if (seen.has(x)) continue
      seen.add(x)
      unit.push(x)
      for (const s of spouses.get(x) ?? []) if (rowSet.has(s)) stack.push(s)
    }
    // People with a place first (by it), then the rest by name.
    unit.sort((a, b) => (ref.get(a) ?? Infinity) - (ref.get(b) ?? Infinity) || nameOf(a).localeCompare(nameOf(b)))
    const refs = unit.map((x) => ref.get(x)).filter((v): v is number => v !== undefined)
    units.push({ ids: unit, ref: refs.length ? refs.reduce((s, v) => s + v, 0) / refs.length : undefined })
  }
  const last = Math.max(0, ...units.map((u) => u.ref ?? 0)) + 1
  units.sort((a, b) => (a.ref ?? last) - (b.ref ?? last))
  const xs = new Map<Id, number>()
  if (pack) {
    units.flatMap((u) => u.ids).forEach((id, i) => xs.set(id, i))
    return xs
  }
  let end = -Infinity
  let drift = 0
  let anchored = 0
  for (const unit of units) {
    const wished = (unit.ref ?? last) - (unit.ids.length - 1) / 2
    const start = Math.max(wished, end + 1)
    unit.ids.forEach((id, i) => xs.set(id, start + i))
    end = start + unit.ids.length - 1
    if (unit.ref !== undefined) {
      drift += start - wished
      anchored++
    }
  }
  // Shift the row back by the average push, so it stays centred on its wishes.
  const shift = anchored ? drift / anchored : 0
  for (const [id, x] of xs) xs.set(id, x - shift)
  return xs
}

/**
 * Like `placeRow`, but a sibling with no wish of its own sits next to its sibling,
 * on the outer side: the left one's siblings go left, the right one's go right.
 */
function placeWithSiblings(
  row: Id[],
  ref: Map<Id, number>,
  kin: Map<Id, Kin[]>,
  spouses: Map<Id, Id[]>,
  nameOf: (id: Id) => string,
  pack = false,
): Map<Id, number> {
  const siblingOf = new Map<Id, Id>()
  for (const id of row) {
    if (ref.has(id) || (spouses.get(id) ?? []).some((s) => ref.has(s))) continue
    const sib = (kin.get(id) ?? []).find((k) => k.role === 'sibling' && ref.has(k.id))
    if (sib) siblingOf.set(id, sib.id)
  }
  if (!siblingOf.size) return placeRow(row, ref, spouses, nameOf, pack)
  const first = placeRow(row.filter((id) => !siblingOf.has(id)), ref, spouses, nameOf)
  const xs = [...first.values()]
  const mean = xs.reduce((s, v) => s + v, 0) / xs.length
  const wish = new Map(first)
  for (const [id, sib] of siblingOf) {
    const x = first.get(sib)!
    wish.set(id, x + (x > mean ? 1 : -1))
  }
  return placeRow(row, wish, spouses, nameOf, pack)
}

/**
 * The tree around a character: characters only, `TREE_REACH` generations up and down.
 * Spouses sit side by side; siblings share a row; children sit under their parents.
 * A sibling line is left out when the two share a parent in the tree.
 * Empty when the centre is not a live character.
 */
export function familyTree(centreId: Id, relations: Relation[], entries: Entry[], nameOf: (e: Entry) => string): FamilyTree {
  const people = peopleOf(entries)
  if (!people.has(centreId)) return { nodes: [], edges: [] }
  const { kin, links } = kinIndex(relations, people)
  const gen = members(centreId, kin)
  const name = (id: Id) => nameOf(people.get(id)!)
  const spouses = new Map<Id, Id[]>()
  for (const [me, list] of kin) spouses.set(me, list.filter((k) => k.role === 'spouse').map((k) => k.id))

  const rows = new Map<number, Id[]>()
  for (const [id, g] of gen) rows.set(g, [...(rows.get(g) ?? []), id])

  // The centre's row, packed: cousins left, then siblings and the centre by name, in-laws right.
  const SIDE: Record<string, number> = { sibling: 0, cousin: -1, 'sibling-in-law': 1 }
  const ref0 = new Map<Id, number>([[centreId, 0]])
  for (const k of kin.get(centreId) ?? []) if (gen.get(k.id) === 0 && SIDE[k.role] !== undefined) ref0.set(k.id, SIDE[k.role])
  // Children of the centre's parents are siblings too, stored or not.
  const parentsOf = (id: Id) => (kin.get(id) ?? []).filter((k) => k.role === 'parent').map((k) => k.id)
  const myParents = parentsOf(centreId)
  for (const id of rows.get(0) ?? []) {
    if (!ref0.has(id) && parentsOf(id).some((p) => myParents.includes(p))) ref0.set(id, 0)
  }
  const xs = placeWithSiblings(rows.get(0) ?? [], ref0, kin, spouses, name, true)
  const centreShift = xs.get(centreId)!
  for (const [id, x] of xs) xs.set(id, x - centreShift)

  // Other rows, outwards from the centre: wish to sit over or under the family in the row before.
  for (const direction of [-1, 1]) {
    for (let g = direction; Math.abs(g) <= TREE_REACH; g += direction) {
      const row = rows.get(g)
      if (!row) continue
      const ref = new Map<Id, number>()
      for (const id of row) {
        const near = (kin.get(id) ?? []).filter((k) => gen.get(k.id) === g - direction && xs.has(k.id))
        const lineal = near.filter((k) => GENERATION[k.role] === -direction)
        const use = lineal.length ? lineal : near
        if (use.length) ref.set(id, use.reduce((s, k) => s + xs.get(k.id)!, 0) / use.length)
      }
      for (const [id, x] of placeWithSiblings(row, ref, kin, spouses, name)) xs.set(id, x)
    }
  }

  const round = (x: number) => Math.round(x * 1000) / 1000
  const nodes = [...gen].map(([id, generation]) => ({ entry: people.get(id)!, generation, x: round(xs.get(id)!) }))
  const edges = links
    .filter((r) => gen.has(r.fromId) && gen.has(r.toId))
    .map((relation) => ({ relation, line: lineOf(relation, gen) }))
  // Siblings with a shared parent in the tree are joined through that parent already.
  const parentsIn = (id: Id) =>
    edges.filter((e) => e.line === 'parent' && (e.relation.fromId === id || e.relation.toId === id)).map((e) => otherEnd(e.relation, id)).filter((p) => gen.get(p)! < gen.get(id)!)
  const shareParent = (r: Relation) => parentsIn(r.fromId).some((p) => parentsIn(r.toId).includes(p))
  return { nodes, edges: edges.filter((e) => e.line !== 'sibling' || !shareParent(e.relation)) }
}
