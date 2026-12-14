import { writable } from 'svelte/store'
import type { ListFilter } from '../domain/filter'
import type { StatusFilter } from '../domain/readingStatus'
import type { HomeTab } from '../domain/homeTabs'

/** Home list filter. In memory: it survives navigation, not a relaunch. */
export const listFilter = writable<ListFilter>({})

/** Home tab: a kind or Notes. In memory like the filter; People after a relaunch. */
export const listTab = writable<HomeTab>('character')

/** Library status chip. In memory like the Home filter; All after a relaunch. */
export const libraryStatus = writable<StatusFilter>('all')
