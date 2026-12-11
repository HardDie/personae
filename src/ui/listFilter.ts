import { writable } from 'svelte/store'
import type { ListFilter } from '../domain/filter'
import type { StatusFilter } from '../domain/readingStatus'
import type { EntryKind } from '../domain/types'

/** Home list filter. In memory: it survives navigation, not a relaunch. */
export const listFilter = writable<ListFilter>({})

/** Home list tab. In memory like the filter; People after a relaunch. */
export const listKind = writable<EntryKind>('character')

/** Library status chip. In memory like the Home filter; All after a relaunch. */
export const libraryStatus = writable<StatusFilter>('all')
