import { writable } from 'svelte/store'
import type { ListFilter } from '../domain/filter'

/** Home list filter. In memory: it survives navigation, not a relaunch. */
export const listFilter = writable<ListFilter>({})
