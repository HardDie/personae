import { mainName } from './entry'
import { fuzzyMatches } from './fuzzy'
import { normalize } from './normalize'
import { skeleton } from './translit'
import type { Entry } from './types'

export { normalize }

/** Match quality, best first. 0 = no match. */
export const MATCH = { exact: 6, prefix: 5, word: 4, substring: 3, translit: 2, fuzzy: 1 } as const

/** Score of one name for a query (both already prepared). */
function nameScore(n: string, q: string, nameSkel: string, qSkel: string): number {
  if (n === q) return MATCH.exact
  if (n.startsWith(q)) return MATCH.prefix
  if (n.split(' ').some((word) => word.startsWith(q))) return MATCH.word
  if (n.includes(q)) return MATCH.substring
  if (!qSkel) return 0
  const words = nameSkel.split(' ')
  if (nameSkel.startsWith(qSkel) || words.some((w) => w.startsWith(qSkel))) return MATCH.translit
  if ([nameSkel, ...words].some((w) => fuzzyMatches(qSkel, w))) return MATCH.fuzzy
  return 0
}

/** Score of one entry for a query: 0 = no match, higher = better. Names only. */
export function score(entry: Entry, query: string): number {
  const q = normalize(query)
  if (!q) return MATCH.fuzzy
  const qSkel = skeleton(q)
  let best = 0
  for (const name of entry.names) {
    best = Math.max(best, nameScore(normalize(name.value), q, skeleton(name.value), qSkel))
    if (best === MATCH.exact) break
  }
  return best
}

/** Live entries matching the query, best first, then by name. */
export function search(entries: Entry[], query: string): Entry[] {
  return entries
    .filter((e) => !e.deletedAt)
    .map((e) => ({ e, s: score(e, query) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || mainName(a.e).localeCompare(mainName(b.e)))
    .map((x) => x.e)
}

/** True when the query exactly matches some name, so "Add" is not offered. */
export function hasExactMatch(entries: Entry[], query: string): boolean {
  return entries.some((e) => !e.deletedAt && score(e, query) === MATCH.exact)
}
