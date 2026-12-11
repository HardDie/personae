import type { Role, Scope } from '../domain/relation'
import type { Entry } from '../domain/types'
import type { Dictionary } from './dictionary'
import type { MessageKey } from './en'
import { format, formatDateTime, formatNumber, type Lang, type Params } from './format'
import { roleWord, type Words } from './words'

/** `t('key', { n: 3 })` plus helpers for words, numbers and dates in one language. */
export interface Translator {
  (key: MessageKey, params?: Params): string
  lang: Lang
  /** Chip word for a role, gendered by the other end. */
  role(role: Role, other: Pick<Entry, 'gender'>): string
  /** Words of a built-in relation type; the id itself if the dictionary lacks it. */
  words(typeId: string): Words
  /** A relation's scope: "Book 1 → Book 3", "from Book 2"; empty when unscoped. */
  scope(scope: Scope): string
  /** "today", "yesterday", "5 days ago" for whole days. */
  daysAgo(days: number): string
  number(n: number): string
  dateTime(time: number): string
}

function scopeText(t: (key: MessageKey, params?: Params) => string, scope: Scope): string {
  switch (scope.kind) {
    case 'none':
      return ''
    case 'one':
      return scope.title
    case 'range':
      return t('scope.range', { from: scope.from, until: scope.until })
    case 'from':
      return t('scope.from', { title: scope.title })
    case 'until':
      return t('scope.until', { title: scope.title })
  }
}

/** A translator for `lang`; keys missing in `dict` fall back to `fallback` (English). */
export function createTranslator(lang: Lang, dict: Dictionary, fallback: Dictionary = dict): Translator {
  const t = (key: MessageKey, params?: Params) => format(lang, dict.messages[key] ?? fallback.messages[key] ?? key, params)
  const words = { ...fallback.relationWords, ...dict.relationWords }
  return Object.assign(t, {
    lang,
    role: (role: Role, other: Pick<Entry, 'gender'>) => roleWord(words, role, other.gender, t('relation.related')),
    words: (typeId: string) => words[typeId] ?? { neutral: typeId },
    scope: (scope: Scope) => scopeText(t, scope),
    daysAgo: (days: number) => (days <= 0 ? t('time.today') : days === 1 ? t('time.yesterday') : t('time.daysAgo', { n: days })),
    number: (n: number) => formatNumber(lang, n),
    dateTime: (time: number) => formatDateTime(lang, time),
  })
}
