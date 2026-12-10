/**
 * Edit distance with adjacent swaps (optimal string alignment):
 * insert, delete, replace or swap two neighbours each cost 1.
 */
export function editDistance(a: string, b: string): number {
  const rows = a.length + 1
  const cols = b.length + 1
  const d: number[][] = Array.from({ length: rows }, (_, i) => Array.from({ length: cols }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)))
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
    }
  }
  return d[rows - 1][cols - 1]
}

/** Typos allowed for a query: none below 4 letters, 1 from 4, 2 from 8. */
export function allowedTypos(length: number): number {
  return length >= 8 ? 2 : length >= 4 ? 1 : 0
}

/**
 * True when the query is within the allowed typos of the text, or of the
 * text's beginning (the reader may not have finished typing).
 */
export function fuzzyMatches(query: string, text: string): boolean {
  const k = allowedTypos(query.length)
  if (k === 0) return false
  if (Math.abs(text.length - query.length) <= k && editDistance(query, text) <= k) return true
  return text.length > query.length && editDistance(query, text.slice(0, query.length)) <= k
}
