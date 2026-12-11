// Android share target: a backup file shared to Personae (ADR 020).
// The service worker keeps the file in Cache Storage; Settings takes it out.

/** Manifest `share_target.action`, relative to the app's base path. */
export const SHARE_ACTION = 'share-target'

/** Form field of the shared file, as named in the manifest. */
export const SHARE_FIELD = 'backup'

/** The types the manifest accepts: saved backups are .json, shared ones .txt. */
export const SHARE_ACCEPT = ['application/json', 'text/plain', '.json', '.txt']

/** Where the service worker sends the app after a share. */
export const SHARED_HASH = '#/settings/shared'

const CACHE = 'personae-share'
const KEY = 'shared-backup'
const NAME_HEADER = 'X-File-Name'

/** The parts of Cache Storage used here; tests pass a fake. */
export interface ShareCache {
  put(key: string, response: Response): Promise<void>
  match(key: string): Promise<Response | undefined>
  delete(key: string): Promise<boolean>
}

export interface ShareCaches {
  open(name: string): Promise<ShareCache>
}

/** Cache key: an absolute URL inside the app's scope, e.g. https://…/personae/shared-backup. */
function keyIn(scope: string): string {
  return new URL(KEY, scope).href
}

/** True for the POST the share sheet sends to the action URL. */
export function isShareRequest(method: string, url: string, scope: string): boolean {
  return method === 'POST' && url.split(/[?#]/)[0] === new URL(SHARE_ACTION, scope).href
}

/** Keeps the shared file; a newer share replaces an older one. No file: clears it. */
export async function keepSharedFile(caches: ShareCaches, scope: string, file: File | undefined): Promise<void> {
  const cache = await caches.open(CACHE)
  if (!file) {
    await cache.delete(keyIn(scope))
    return
  }
  const headers = { 'Content-Type': file.type || 'application/octet-stream', [NAME_HEADER]: encodeURIComponent(file.name) }
  await cache.put(keyIn(scope), new Response(file, { headers }))
}

/** Takes the shared file out: it is returned once, then gone. */
export async function takeSharedFile(caches: ShareCaches, scope: string): Promise<File | undefined> {
  const cache = await caches.open(CACHE)
  const response = await cache.match(keyIn(scope))
  if (!response) return undefined
  await cache.delete(keyIn(scope))
  const name = decodeURIComponent(response.headers.get(NAME_HEADER) ?? KEY)
  return new File([await response.blob()], name, { type: response.headers.get('Content-Type') ?? '' })
}
