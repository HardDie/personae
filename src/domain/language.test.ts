import { describe, expect, it } from 'vitest'
import { LANGUAGE_CHOICES, parseLanguageChoice, resolveLanguage } from './language'

describe('language', () => {
  it('offers System, English, Russian', () => {
    expect(LANGUAGE_CHOICES).toEqual(['system', 'en', 'ru'])
  })

  it('reads only known choices', () => {
    expect(parseLanguageChoice('ru')).toBe('ru')
    expect(parseLanguageChoice('en')).toBe('en')
    expect(parseLanguageChoice('de')).toBe('system')
    expect(parseLanguageChoice(null)).toBe('system')
  })

  it('follows the browser on system, else the choice', () => {
    expect(resolveLanguage('system', 'ru-RU')).toBe('ru')
    expect(resolveLanguage('system', 'RU')).toBe('ru')
    expect(resolveLanguage('system', 'en-US')).toBe('en')
    expect(resolveLanguage('system', 'uk-UA')).toBe('en')
    expect(resolveLanguage('system', undefined)).toBe('en')
    expect(resolveLanguage('en', 'ru-RU')).toBe('en')
    expect(resolveLanguage('ru', 'en-US')).toBe('ru')
  })
})
