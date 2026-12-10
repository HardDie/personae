import { registerSW } from 'virtual:pwa-register'
import { writable } from 'svelte/store'

/** True when a new version is downloaded and waiting for a reload. */
export const updateReady = writable(false)

let applyUpdate: (reload?: boolean) => Promise<void> = async () => {}

export function startUpdateChecks(): void {
  applyUpdate = registerSW({
    onNeedRefresh: () => updateReady.set(true),
    onRegisteredSW(_url, registration) {
      if (!registration) return
      // Check for a new version whenever the app comes back to the foreground.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') registration.update()
      })
    },
  })
}

export function reloadToUpdate(): Promise<void> {
  return applyUpdate(true)
}
