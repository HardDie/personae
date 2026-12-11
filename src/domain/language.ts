/** UI languages. */
export type Lang = 'en' | 'ru'

/** What the reader picked in Settings. "system" follows the browser. */
export type LanguageChoice = 'system' | Lang

export const LANGUAGE_CHOICES: readonly LanguageChoice[] = ['system', 'en', 'ru']

/**
 * Per-device key in localStorage. The inline script in `index.html` reads it
 * before the first paint, so it must stay in sync with this file.
 */
export const LANGUAGE_KEY = 'personae-lang'

/** Unknown or missing values mean "system". */
export function parseLanguageChoice(raw: string | null | undefined): LanguageChoice {
  return raw === 'en' || raw === 'ru' ? raw : 'system'
}

/** Russian for a Russian browser ("ru", "ru-RU"); English for any other. */
export function resolveLanguage(choice: LanguageChoice, browserLanguage: string | undefined): Lang {
  if (choice !== 'system') return choice
  return browserLanguage?.toLowerCase().startsWith('ru') ? 'ru' : 'en'
}
