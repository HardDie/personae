// The local graph of one entry: the entry and its neighbours. ADR 017.
import { roleGroup, roleOf, type Role } from './relation'
import { GROUP_ORDER } from './relationTypes'
import type { Entry, Id, Relation, RelationGroup } from './types'

export interface GraphNode {
  entry: Entry
  /** True for the entry the graph is about. */
  centre: boolean
}

/**
 * One relation as a line. `near` is the centre, or the record's `toId` between two neighbours;
 * `role` is what `far` is to `near`, so the word describes the far end, as on a card.
 */
export interface GraphEdge {
  relation: Relation
  nearId: Id
  farId: Id
  role: Role
  group: RelationGroup
}

export interface LocalGraph {
  nodes: GraphNode[]
  edges: GraphEdge[]
}

/**
 * The centre, every live entry related to it, and every live relation among them.
 * All kinds take part. Deleted entries and relations to them are skipped.
 * Neighbours come by the group of their tie to the centre (`order`), then by name:
 * a layout that walks them round a ring keeps each group together.
 * Empty when the centre is missing or deleted.
 */
export function localGraph(
  centreId: Id,
  relations: Relation[],
  entries: Entry[],
  nameOf: (e: Entry) => string,
  order: readonly RelationGroup[] = GROUP_ORDER,
): LocalGraph {
  const live = new Map(entries.filter((e) => !e.deletedAt).map((e) => [e.id, e]))
  if (!live.has(centreId)) return { nodes: [], edges: [] }
  const links = relations.filter((r) => !r.deletedAt && r.fromId !== r.toId && live.has(r.fromId) && live.has(r.toId))
  const inGraph = new Set([centreId])
  for (const r of links) {
    if (r.fromId === centreId) inGraph.add(r.toId)
    if (r.toId === centreId) inGraph.add(r.fromId)
  }
  const edges: GraphEdge[] = []
  for (const r of links) {
    if (!inGraph.has(r.fromId) || !inGraph.has(r.toId)) continue
    const nearId = r.fromId === centreId ? r.fromId : r.toId
    const farId = nearId === r.fromId ? r.toId : r.fromId
    const role = roleOf(r, nearId)
    edges.push({ relation: r, nearId, farId, role, group: roleGroup(role) })
  }
  const rank = (id: Id) =>
    Math.min(...edges.filter((e) => e.nearId === centreId && e.farId === id).map((e) => order.indexOf(e.group)))
  const neighbours = [...inGraph]
    .filter((id) => id !== centreId)
    .map((id) => ({ entry: live.get(id)!, rank: rank(id) }))
    .sort((a, b) => a.rank - b.rank || nameOf(a.entry).localeCompare(nameOf(b.entry)))
  return {
    nodes: [{ entry: live.get(centreId)!, centre: true }, ...neighbours.map((n) => ({ entry: n.entry, centre: false }))],
    edges,
  }
}

/** True when the graph has anything besides the centre. */
export function hasNeighbours(graph: LocalGraph): boolean {
  return graph.nodes.length > 1
}

/** Relation groups drawn, in legend order. */
export function groupsIn(edges: { group: RelationGroup }[], order: readonly RelationGroup[]): RelationGroup[] {
  return order.filter((g) => edges.some((e) => e.group === g))
}
