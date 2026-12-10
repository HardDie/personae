import { describe, expect, it } from 'vitest'
import { skeleton, toLatin } from './translit'

describe('toLatin', () => {
  it('transliterates Cyrillic and keeps other characters', () => {
    expect(toLatin('щука и еж')).toBe('shuka i ezh')
    expect(toLatin('abc 1')).toBe('abc 1')
  })
})

describe('skeleton', () => {
  it('folds translation spellings together', () => {
    expect(skeleton('Джон')).toBe(skeleton('Jon'))
    expect(skeleton('Тирион')).toBe(skeleton('Tyrion'))
    expect(skeleton('Эддард')).toBe(skeleton('Eddard'))
    expect(skeleton('Кхал Дрого')).toBe(skeleton('Khal Drogo'))
    expect(skeleton('Хоуп')).toBe(skeleton('Khoup'))
  })

  it('normalizes case, accents and spaces', () => {
    expect(skeleton('  Éowyn  ')).toBe('eovin')
  })
})
