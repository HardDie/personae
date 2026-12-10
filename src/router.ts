export type Route =
  | { name: 'home' }
  | { name: 'settings' }
  | { name: 'library' }
  | { name: 'bulk' }
  | { name: 'entry'; id: string }
  | { name: 'relate'; id: string }
  | { name: 'work'; id: string }

/** Parses a location hash like "#/entry/abc" into a route. */
export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  if (parts[0] === 'settings') return { name: 'settings' }
  if (parts[0] === 'library') return { name: 'library' }
  if (parts[0] === 'bulk') return { name: 'bulk' }
  if (parts[0] === 'entry' && parts[1] && parts[2] === 'relate') return { name: 'relate', id: decodeURIComponent(parts[1]) }
  if (parts[0] === 'entry' && parts[1]) return { name: 'entry', id: decodeURIComponent(parts[1]) }
  if (parts[0] === 'work' && parts[1]) return { name: 'work', id: decodeURIComponent(parts[1]) }
  return { name: 'home' }
}

export function entryHref(id: string): string {
  return `#/entry/${encodeURIComponent(id)}`
}

/** The relation picker of an entry. */
export function relateHref(id: string): string {
  return `${entryHref(id)}/relate`
}

export function workHref(id: string): string {
  return `#/work/${encodeURIComponent(id)}`
}
