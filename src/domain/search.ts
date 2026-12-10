import { mainName } from './entry'
import type { Entry } from './types'

/** Lowercase, strip accents, collapse spaces, treat ё as е. */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Score of one entry for a query: 0 = no match, higher = better. */
export function score(entry: Entry, query: string): number {
  const q = normalize(query)
  if (!q) return 1
  let best = 0
  for (const name of entry.names) {
    const n = normalize(name.value)
    if (n === q) best = Math.max(best, 4)
    else if (n.startsWith(q)) best = Math.max(best, 3)
    else if (n.split(' ').some((word) => word.startsWith(q))) best = Math.max(best, 2)
    else if (n.includes(q)) best = Math.max(best, 1)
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
  return entries.some((e) => !e.deletedAt && score(e, query) === 4)
}
