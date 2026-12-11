// Pure message formatting: placeholders, plurals, numbers and dates by language.
// No Svelte, no stores: unit-tested directly.

/** UI languages. Russian joins in phase 10b. */
export type Lang = 'en' | 'ru'

/** Plural forms by `Intl.PluralRules` category. `other` is the fallback. */
export interface Plural {
  zero?: string
  one?: string
  two?: string
  few?: string
  many?: string
  other: string
}

/** A message: plain text, or plural forms picked by the `n` parameter. */
export type Message = string | Plural

export type Params = Record<string, string | number>

const pluralRules = new Map<Lang, Intl.PluralRules>()
const numberFormats = new Map<Lang, Intl.NumberFormat>()

function rulesFor(lang: Lang): Intl.PluralRules {
  let rules = pluralRules.get(lang)
  if (!rules) pluralRules.set(lang, (rules = new Intl.PluralRules(lang)))
  return rules
}

/** A number in the language's style: 1,234 in English, 1 234 in Russian. */
export function formatNumber(lang: Lang, n: number): string {
  let format = numberFormats.get(lang)
  if (!format) numberFormats.set(lang, (format = new Intl.NumberFormat(lang)))
  return format.format(n)
}

/** Date and time in the language's style. */
export function formatDateTime(lang: Lang, time: number): string {
  return new Date(time).toLocaleString(lang)
}

/** The plural form for `n`: Russian 1 → one, 2 → few, 5 → many. */
export function pluralForm(lang: Lang, plural: Plural, n: number): string {
  const category = rulesFor(lang).select(n) as keyof Plural
  return plural[category] ?? plural.other
}

/** Fills `{name}` placeholders; numbers get the language's style. Unknown names stay as they are. */
export function interpolate(lang: Lang, text: string, params: Params = {}): string {
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const value = params[name]
    if (value === undefined) return whole
    return typeof value === 'number' ? formatNumber(lang, value) : value
  })
}

/** A message as text: the plural form by `params.n`, then placeholders. */
export function format(lang: Lang, message: Message, params: Params = {}): string {
  const text = typeof message === 'string' ? message : pluralForm(lang, message, Number(params.n ?? 0))
  return interpolate(lang, text, params)
}
