import { LANGUAGE_KEY, parseLanguageChoice, resolveLanguage, type LanguageChoice } from '../domain/language'
import { lang } from '../i18n'

// The language is device state in localStorage, like the theme:
// the inline script in index.html sets <html lang> before the first paint.

export function languageChoice(): LanguageChoice {
  try {
    return parseLanguageChoice(localStorage.getItem(LANGUAGE_KEY))
  } catch {
    return 'system' // storage blocked: follow the browser
  }
}

/** Sets the UI language and `<html lang>`. */
export function applyLanguage(choice = languageChoice()): void {
  const next = resolveLanguage(choice, navigator.language)
  document.documentElement.lang = next
  lang.set(next)
}

export function setLanguageChoice(choice: LanguageChoice): void {
  try {
    if (choice === 'system') localStorage.removeItem(LANGUAGE_KEY)
    else localStorage.setItem(LANGUAGE_KEY, choice)
  } catch {
    // Not saved; still shown until the app closes.
  }
  applyLanguage(choice)
}

/** Follows the browser language changing while the app is open. */
export function followSystemLanguage(): void {
  window.addEventListener('languagechange', () => applyLanguage())
  applyLanguage()
}
