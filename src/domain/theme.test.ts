import { describe, expect, it } from 'vitest'
import indexHtml from '../../index.html?raw'
import { parseThemeChoice, resolveTheme, THEME_CHOICES, THEME_COLOR, THEME_KEY, THEME_LABEL } from './theme'

describe('theme', () => {
  it('offers System, Light, Night', () => {
    expect(THEME_CHOICES.map((c) => THEME_LABEL[c])).toEqual(['System', 'Light', 'Night'])
  })

  it('reads unknown or missing values as system', () => {
    expect(parseThemeChoice('night')).toBe('night')
    expect(parseThemeChoice('light')).toBe('light')
    expect(parseThemeChoice('dark')).toBe('system')
    expect(parseThemeChoice(null)).toBe('system')
    expect(parseThemeChoice(undefined)).toBe('system')
  })

  it('follows the phone only on system', () => {
    expect(resolveTheme('system', true)).toBe('night')
    expect(resolveTheme('system', false)).toBe('light')
    expect(resolveTheme('light', true)).toBe('light')
    expect(resolveTheme('night', false)).toBe('night')
  })

  it('matches the inline script in index.html', () => {
    expect(indexHtml).toContain(`'${THEME_KEY}'`)
    expect(indexHtml).toContain(`'${THEME_COLOR.light}'`)
    expect(indexHtml).toContain(`'${THEME_COLOR.night}'`)
  })
})
