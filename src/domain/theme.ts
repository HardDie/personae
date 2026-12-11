/** What the reader picked in Settings. "system" follows the phone. */
export type ThemeChoice = 'system' | 'light' | 'night'

/** The theme actually shown. */
export type Theme = 'light' | 'night'

export const THEME_CHOICES: readonly ThemeChoice[] = ['system', 'light', 'night']

export const THEME_LABEL: Record<ThemeChoice, string> = { system: 'System', light: 'Light', night: 'Night' }

/**
 * Per-device key in localStorage. The inline script in `index.html` reads it
 * before the first paint, so it must stay in sync with this file.
 */
export const THEME_KEY = 'personae-theme'

/** Browser bar colour per theme: oxblood by day, night paper at night. */
export const THEME_COLOR: Record<Theme, string> = { light: '#7a2e2e', night: '#1e1a16' }

/** Unknown or missing values mean "system". */
export function parseThemeChoice(raw: string | null | undefined): ThemeChoice {
  return raw === 'light' || raw === 'night' ? raw : 'system'
}

export function resolveTheme(choice: ThemeChoice, systemDark: boolean): Theme {
  if (choice === 'system') return systemDark ? 'night' : 'light'
  return choice
}
