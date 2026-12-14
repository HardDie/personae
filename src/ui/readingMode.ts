import { writable } from 'svelte/store'

/**
 * Reading mode, in memory only: it lasts while the app runs.
 * A fresh start (reload, relaunch) begins with it off.
 * Home toggles it; the header hides Settings while on.
 */
export const readingMode = writable(false)
