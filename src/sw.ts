/// <reference lib="webworker" />
// The service worker (ADR 001, 020): offline precache, the update prompt, and
// the Android share target. vite-plugin-pwa builds it in `injectManifest` mode.
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute, type PrecacheEntry } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { isShareRequest, keepSharedFile, SHARE_FIELD, SHARED_HASH } from './pwa/shareTarget'

declare let self: ServiceWorkerGlobalScope & { __WB_MANIFEST: (PrecacheEntry | string)[] }

// Every built file, the lazy Cytoscape chunk too; the list is filled in at build time.
precacheAndRoute(self.__WB_MANIFEST)
cleanupOutdatedCaches()
// Any page of the app opens index.html; routes live in the hash.
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')))

// "Reload" on the update banner: the waiting worker takes over (prompt mode).
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') void self.skipWaiting()
})

// A file shared to Personae: keep it, then open Settings, which offers the import.
self.addEventListener('fetch', (event) => {
  const { request } = event
  if (!isShareRequest(request.method, request.url, self.registration.scope)) return
  event.respondWith(
    (async () => {
      try {
        const file = (await request.formData()).get(SHARE_FIELD)
        await keepSharedFile(caches, self.registration.scope, file instanceof File ? file : undefined)
      } catch (e) {
        // Settings then says no file came; the app still opens.
        console.error('Share target:', e)
      }
      return Response.redirect(new URL(SHARED_HASH, self.registration.scope).href, 303)
    })(),
  )
})
