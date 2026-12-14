import { writable } from 'svelte/store'

/**
 * Reading mode as saved on this device; null until read, so nothing flashes.
 * App loads it at launch; Home toggles it; the header hides Settings while on.
 */
export const readingMode = writable<boolean | null>(null)
