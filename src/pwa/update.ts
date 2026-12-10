import { registerSW } from 'virtual:pwa-register'
import { writable } from 'svelte/store'

/** True when a new version is downloaded and waiting for a reload. */
export const updateReady = writable(false)

let applyUpdate: (reload?: boolean) => Promise<void> = async () => {}
let registration: ServiceWorkerRegistration | undefined

export function startUpdateChecks(): void {
  applyUpdate = registerSW({
    onNeedRefresh: () => updateReady.set(true),
    onRegisteredSW(_url, r) {
      registration = r
      if (!r) return
      // Check for a new version whenever the app comes back to the foreground.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') r.update()
      })
    },
  })
}

/** Asks the server for a new version. False when the check is impossible (dev, offline). */
export async function checkForUpdate(): Promise<boolean> {
  if (!registration || !navigator.onLine) return false
  await registration.update()
  return true
}

export function reloadToUpdate(): Promise<void> {
  return applyUpdate(true)
}
