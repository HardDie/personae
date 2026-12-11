import type { Id, Universe, Work, WorkOrder } from './types'

export interface LibraryGroup {
  universe: Universe
  works: Work[]
  /** Series name, or the work title when the universe holds one work. */
  title: string
  /** Two or more works: shown as a series. */
  isSeries: boolean
}

const live = <T extends { deletedAt?: number }>(items: T[]) => items.filter((x) => !x.deletedAt)
const byCreated = (a: { createdAt: number }, b: { createdAt: number }) => a.createdAt - b.createdAt

/** The orders a series can list its works in; `release` is the default. */
export const WORK_ORDERS: readonly WorkOrder[] = ['release', 'story']

export function isWorkOrder(value: unknown): value is WorkOrder {
  return WORK_ORDERS.includes(value as WorkOrder)
}

type Sortable = Pick<Work, 'createdAt' | 'year' | 'storyOrder'>

/** Numbers first, smallest first; works without one go after. */
function byNumber(a: number | undefined, b: number | undefined): number {
  const hasA = typeof a === 'number'
  const hasB = typeof b === 'number'
  if (hasA && hasB) return a - b
  return hasA ? -1 : hasB ? 1 : 0
}

/**
 * The one comparator for the works of a series.
 * `release`: by year, then the order added.
 * `story`: by story number, then year, then the order added.
 * Works without a value go after those with one.
 */
export function compareWorks(order: WorkOrder): (a: Sortable, b: Sortable) => number {
  if (order === 'story') return (a, b) => byNumber(a.storyOrder, b.storyOrder) || byNumber(a.year, b.year) || byCreated(a, b)
  return (a, b) => byNumber(a.year, b.year) || byCreated(a, b)
}

/** A sorted copy of one series' works. */
export function sortWorks<T extends Sortable>(works: readonly T[], order: WorkOrder): T[] {
  return [...works].sort(compareWorks(order))
}

/**
 * Works of many series: each series in its own order.
 * Series follow each other by their oldest work.
 */
export function inSeriesOrder<T extends Sortable & Pick<Work, 'universeId'>>(works: readonly T[], universes: readonly Universe[]): T[] {
  const orderOf = new Map(universes.map((u) => [u.id, u.workOrder]))
  const groups = new Map<Id, T[]>()
  for (const w of [...works].sort(byCreated)) {
    const group = groups.get(w.universeId)
    if (group) group.push(w)
    else groups.set(w.universeId, [w])
  }
  return [...groups].flatMap(([id, own]) => sortWorks(own, orderOf.get(id) ?? 'release'))
}

/** A universe is shown as a series only once it has a second work. */
export function universeTitle(universe: Universe, works: Work[]): string {
  return works.length === 1 ? works[0].title : universe.name
}

/** Live universes with their live works in series order, sorted by title. Empty universes are skipped. */
export function groupLibrary(universes: Universe[], works: Work[]): LibraryGroup[] {
  const liveWorks = live(works).sort(byCreated)
  return live(universes)
    .map((universe) => {
      const own = sortWorks(liveWorks.filter((w) => w.universeId === universe.id), universe.workOrder)
      return { universe, works: own, title: universeTitle(universe, own), isSeries: own.length > 1 }
    })
    .filter((g) => g.works.length > 0)
    .sort((a, b) => a.title.localeCompare(b.title))
}

/** The work being read: the chosen one if it is still there, else the oldest live work. */
export function resolveCurrentWork<T extends Pick<Work, 'id' | 'createdAt' | 'deletedAt'>>(works: T[], readingNowId?: Id): T | undefined {
  const liveWorks = live(works).sort(byCreated)
  return liveWorks.find((w) => w.id === readingNowId) ?? liveWorks[0]
}
