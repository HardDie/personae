// The full graph of a series or of one book in it. ADR 018.
import { roleGroup, roleOf, type Role } from './relation'
import type { Entry, EntryKind, Id, Relation, RelationGroup } from './types'

/** What the graph shows: the book read now, or every book of the series. */
export type GraphScope = 'work' | 'series'

export interface GraphFilter {
  /** Only entries that appear in this work; all entries of the series when absent. */
  workId?: Id
  hiddenKinds?: readonly EntryKind[]
  hiddenGroups?: readonly RelationGroup[]
}

export interface UniverseNode {
  entry: Entry
  /** Lines drawn at this node, after the filter. */
  degree: number
}

export interface UniverseEdge {
  relation: Relation
  group: RelationGroup
}

export interface UniverseGraph {
  nodes: UniverseNode[]
  edges: UniverseEdge[]
}

/** The group of a relation; the same from either end. */
export function relationGroup(relation: Relation): RelationGroup {
  return roleGroup(roleOf(relation, relation.toId))
}

/**
 * Live entries in the scope, by name; entries without relations too.
 * With a work: only entries that appear in it, as the Home list's work filter.
 * Lines join two drawn entries only. Hidden kinds drop their entries and lines;
 * hidden groups drop lines only.
 */
export function universeGraph(
  entries: readonly Entry[],
  relations: readonly Relation[],
  nameOf: (e: Entry) => string,
  filter: GraphFilter = {},
): UniverseGraph {
  const kinds = filter.hiddenKinds ?? []
  const groups = filter.hiddenGroups ?? []
  const shown = entries
    .filter((e) => !e.deletedAt && !kinds.includes(e.kind))
    .filter((e) => !filter.workId || e.workIds.includes(filter.workId))
    .sort((a, b) => nameOf(a).localeCompare(nameOf(b)) || a.id.localeCompare(b.id))
  const ids = new Set(shown.map((e) => e.id))
  const edges: UniverseEdge[] = relations
    .filter((r) => !r.deletedAt && r.fromId !== r.toId && ids.has(r.fromId) && ids.has(r.toId))
    .map((r) => ({ relation: r, group: relationGroup(r) }))
    .filter((e) => !groups.includes(e.group))
  const degree = new Map<Id, number>()
  for (const { relation: r } of edges) {
    degree.set(r.fromId, (degree.get(r.fromId) ?? 0) + 1)
    degree.set(r.toId, (degree.get(r.toId) ?? 0) + 1)
  }
  return { nodes: shown.map((entry) => ({ entry, degree: degree.get(entry.id) ?? 0 })), edges }
}

/** Kinds among the entries, in the given order: the kind chips. */
export function kindsIn(entries: readonly Pick<Entry, 'kind'>[], order: readonly EntryKind[]): EntryKind[] {
  return order.filter((k) => entries.some((e) => e.kind === k))
}

/** The node and everyone joined to it by a drawn line. */
export function neighbourhood(graph: UniverseGraph, id: Id): Set<Id> {
  const near = new Set([id])
  for (const { relation: r } of graph.edges) {
    if (r.fromId === id) near.add(r.toId)
    if (r.toId === id) near.add(r.fromId)
  }
  return near
}

/** A picked node's own lines; `role` is what `farId` is to the picked node, as on its card. */
export function linesOf(graph: UniverseGraph, id: Id): { relation: Relation; farId: Id; role: Role }[] {
  return graph.edges
    .filter(({ relation: r }) => r.fromId === id || r.toId === id)
    .map(({ relation: r }) => ({ relation: r, farId: r.fromId === id ? r.toId : r.fromId, role: roleOf(r, id) }))
}

/** Adds the item when missing, removes it when present: a chip toggle. */
export function toggled<T>(list: readonly T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item]
}
