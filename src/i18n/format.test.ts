import { describe, expect, it } from 'vitest'
import { format, formatDateTime, formatNumber, interpolate, pluralForm, type Plural } from './format'

const ruDays: Plural = { one: '{n} день', few: '{n} дня', many: '{n} дней', other: '{n} дня' }
const enDays: Plural = { one: '{n} day', other: '{n} days' }

describe('plurals', () => {
  it('picks Russian one / few / many', () => {
    const cases: [number, string][] = [
      [1, '1 день'],
      [2, '2 дня'],
      [5, '5 дней'],
      [11, '11 дней'],
      [21, '21 день'],
      [22, '22 дня'],
      [25, '25 дней'],
    ]
    for (const [n, text] of cases) expect(format('ru', ruDays, { n }), String(n)).toBe(text)
  })

  it('picks English one / other', () => {
    expect([1, 2, 5, 11, 21, 22, 25].map((n) => format('en', enDays, { n }))).toEqual([
      '1 day',
      '2 days',
      '5 days',
      '11 days',
      '21 days',
      '22 days',
      '25 days',
    ])
  })

  it('falls back to other when a form is missing', () => {
    expect(pluralForm('ru', { other: 'x' }, 3)).toBe('x')
    expect(pluralForm('en', { other: 'x' }, 1)).toBe('x')
  })
})

describe('numbers and placeholders', () => {
  it('formats numbers by language', () => {
    expect(formatNumber('en', 1234)).toBe('1,234')
    expect(formatNumber('ru', 1234)).toBe('1 234')
    expect(format('ru', ruDays, { n: 1021 })).toBe('1 021 день')
  })

  it('fills placeholders and keeps unknown ones', () => {
    expect(interpolate('en', 'Add “{name}” {n}', { name: 'Arya', n: 3 })).toBe('Add “Arya” 3')
    expect(interpolate('en', 'Hi {who}')).toBe('Hi {who}')
    expect(format('en', 'plain')).toBe('plain')
  })

  it('formats dates by language', () => {
    const time = new Date(2026, 11, 10, 9, 5).getTime()
    expect(formatDateTime('en', time)).toContain('12/10/2026')
    expect(formatDateTime('ru', time)).toContain('10.12.2026')
  })
})
