export type Route =
  | { name: 'home' }
  | { name: 'settings'; shared?: true }
  | { name: 'library' }
  | { name: 'bulk' }
  | { name: 'entry'; id: string }
  | { name: 'relate'; id: string; role?: string }
  | { name: 'work'; id: string }
  | { name: 'trash' }
  | { name: 'merge'; id: string }
  | { name: 'graph'; id: string }
  | { name: 'tree'; id: string }
  | { name: 'universe'; id: string; full: boolean }

/** Parses a location hash like "#/entry/abc" into a route. */
export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  // A file shared to the app waits for Settings (ADR 020).
  if (parts[0] === 'settings') return parts[1] === 'shared' ? { name: 'settings', shared: true } : { name: 'settings' }
  if (parts[0] === 'library') return { name: 'library' }
  if (parts[0] === 'bulk') return { name: 'bulk' }
  if (parts[0] === 'trash') return { name: 'trash' }
  if (parts[0] === 'universe' && parts[1] && parts[2] === 'graph')
    return { name: 'universe', id: decodeURIComponent(parts[1]), full: parts[3] === 'full' }
  if (parts[0] === 'entry' && parts[1] && parts[2] === 'merge') return { name: 'merge', id: decodeURIComponent(parts[1]) }
  if (parts[0] === 'entry' && parts[1] && parts[2] === 'graph') return { name: 'graph', id: decodeURIComponent(parts[1]) }
  if (parts[0] === 'entry' && parts[1] && parts[2] === 'tree') return { name: 'tree', id: decodeURIComponent(parts[1]) }
  if (parts[0] === 'entry' && parts[1] && parts[2] === 'relate') {
    const id = decodeURIComponent(parts[1])
    return parts[3] ? { name: 'relate', id, role: decodeURIComponent(parts[3]) } : { name: 'relate', id }
  }
  if (parts[0] === 'entry' && parts[1]) return { name: 'entry', id: decodeURIComponent(parts[1]) }
  if (parts[0] === 'work' && parts[1]) return { name: 'work', id: decodeURIComponent(parts[1]) }
  return { name: 'home' }
}

export function entryHref(id: string): string {
  return `#/entry/${encodeURIComponent(id)}`
}

/** The relation picker of an entry; with a role it skips the type step. */
export function relateHref(id: string, role?: string): string {
  return `${entryHref(id)}/relate${role ? `/${encodeURIComponent(role)}` : ''}`
}

export function workHref(id: string): string {
  return `#/work/${encodeURIComponent(id)}`
}

/** The merge screen of an entry: pick the entry it duplicates. */
export function mergeHref(id: string): string {
  return `${entryHref(id)}/merge`
}

/** The local graph of an entry: it and its neighbours. */
export function graphHref(id: string): string {
  return `${entryHref(id)}/graph`
}

/** The family tree of a character. */
export function treeHref(id: string): string {
  return `${entryHref(id)}/tree`
}

/** The graph of a whole series; `full` hides everything but the graph. */
export function universeGraphHref(id: string, full = false): string {
  return `#/universe/${encodeURIComponent(id)}/graph${full ? '/full' : ''}`
}
