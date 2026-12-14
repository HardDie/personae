import { writable } from 'svelte/store'

/**
 * The "Keep screen awake" choice, read once at launch and changed in Settings.
 * The lock is held only while this is on and reading mode is on.
 */
export const keepAwakeChoice = writable(false)
