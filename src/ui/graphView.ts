import { writable } from 'svelte/store'
import type { EntryKind, RelationGroup } from '../domain/types'
import type { GraphScope } from '../domain/universeGraph'

export interface GraphView {
  scope: GraphScope
  hiddenKinds: EntryKind[]
  hiddenGroups: RelationGroup[]
}

/** Series graph scope and filter. In memory like the Home filter: it survives navigation, not a relaunch. */
export const graphView = writable<GraphView>({ scope: 'work', hiddenKinds: [], hiddenGroups: [] })
