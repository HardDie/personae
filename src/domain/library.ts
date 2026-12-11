import type { Id, Universe, Work } from './types'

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

/** A universe is shown as a series only once it has a second work. */
export function universeTitle(universe: Universe, works: Work[]): string {
  return works.length === 1 ? works[0].title : universe.name
}

/** Live universes with their live works, sorted by title. Empty universes are skipped. */
export function groupLibrary(universes: Universe[], works: Work[]): LibraryGroup[] {
  const liveWorks = live(works).sort(byCreated)
  return live(universes)
    .map((universe) => {
      const own = liveWorks.filter((w) => w.universeId === universe.id)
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
