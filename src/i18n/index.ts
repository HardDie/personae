// The UI language as a Svelte store. Components use `$t('key')`.
import { derived, writable } from 'svelte/store'
import type { Dictionary } from './dictionary'
import { en } from './en'
import type { Lang } from './format'
import { createTranslator } from './translator'

export type { MessageKey } from './en'
export type { Lang } from './format'
export type { Translator } from './translator'

/** Dictionaries by language; Russian joins in phase 10b. */
const DICTIONARIES: Partial<Record<Lang, Dictionary>> = { en }

/** The current UI language. Only English until the language switch lands. */
export const lang = writable<Lang>('en')

export const t = derived(lang, (l) => createTranslator(l, DICTIONARIES[l] ?? en, en))
