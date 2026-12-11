// The UI language as a Svelte store. Components use `$t('key')`.
import { derived, writable } from 'svelte/store'
import type { Dictionary } from './dictionary'
import { en } from './en'
import type { Lang } from './format'
import { ru } from './ru'
import { createTranslator } from './translator'

export type { MessageKey } from './en'
export type { Lang } from './format'
export type { Translator } from './translator'

const DICTIONARIES: Record<Lang, Dictionary> = { en, ru }

/** The current UI language; `src/ui/language.ts` sets it from the reader's choice. */
export const lang = writable<Lang>('en')

export const t = derived(lang, (l) => createTranslator(l, DICTIONARIES[l], en))
