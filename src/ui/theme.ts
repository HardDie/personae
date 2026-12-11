import { parseThemeChoice, resolveTheme, THEME_COLOR, THEME_KEY, type ThemeChoice } from '../domain/theme'

// The theme is device state in localStorage, not IndexedDB:
// the inline script in index.html must read it synchronously before the first paint.

const dark = () => matchMedia('(prefers-color-scheme: dark)')

export function themeChoice(): ThemeChoice {
  try {
    return parseThemeChoice(localStorage.getItem(THEME_KEY))
  } catch {
    return 'system' // storage blocked: follow the phone
  }
}

/** Sets `data-theme` on <html> and the browser bar colour. */
export function applyTheme(choice = themeChoice()): void {
  const theme = resolveTheme(choice, dark().matches)
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme])
}

export function setThemeChoice(choice: ThemeChoice): void {
  try {
    if (choice === 'system') localStorage.removeItem(THEME_KEY)
    else localStorage.setItem(THEME_KEY, choice)
  } catch {
    // Not saved; still shown until the app closes.
  }
  applyTheme(choice)
}

/** Follows the phone switching day/night while the app is open. */
export function followSystemTheme(): void {
  dark().addEventListener('change', () => applyTheme())
  applyTheme()
}
