import { describe, expect, it } from 'vitest'
import { RELATION_TYPES } from '../domain/relationTypes'
import { en } from './en'
import type { Message } from './format'
import { ru } from './ru'
import { createTranslator } from './translator'

const t = createTranslator('ru', ru, en)
const texts = (m: Message) => (typeof m === 'string' ? [m] : Object.values(m).filter((x): x is string => x !== undefined))
const placeholders = (m: Message) => [...new Set(texts(m).flatMap((s) => s.match(/\{\w+\}/g) ?? []))].sort()

describe('Russian dictionary', () => {
  it('has exactly the English keys, none empty', () => {
    expect(Object.keys(ru.messages).sort()).toEqual(Object.keys(en.messages).sort())
    for (const [key, message] of Object.entries(ru.messages)) {
      for (const text of texts(message)) expect(text.trim(), key).not.toBe('')
    }
  })

  it('uses only English placeholders; may drop a name, never a count', () => {
    for (const [key, message] of Object.entries(ru.messages)) {
      const english = placeholders(en.messages[key as keyof typeof en.messages])
      for (const p of placeholders(message)) expect(english, key).toContain(p)
      if (english.includes('{n}')) expect(placeholders(message), key).toContain('{n}')
    }
  })

  it('gives every English plural all Russian forms', () => {
    for (const [key, message] of Object.entries(en.messages)) {
      if (typeof message === 'string') continue
      expect(Object.keys(ru.messages[key as keyof typeof en.messages]).sort(), key).toEqual(['few', 'many', 'one', 'other'])
    }
  })

  it('has words for every built-in relation type', () => {
    for (const type of RELATION_TYPES) expect(ru.relationWords[type.id]?.neutral, type.id).toBeTruthy()
  })
})

describe('Russian plurals', () => {
  const counts = [1, 2, 5, 11, 21, 22, 25]

  it('count days', () => {
    expect(counts.map((n) => t('trash.daysLeft', { n }))).toEqual([
      'остался 1 день',
      'осталось 2 дня',
      'осталось 5 дней',
      'осталось 11 дней',
      'остался 21 день',
      'осталось 22 дня',
      'осталось 25 дней',
    ])
    expect(t.daysAgo(21)).toBe('21 день назад')
    expect(t.daysAgo(1)).toBe('вчера')
  })

  it('count entries of each kind', () => {
    expect(counts.map((n) => t('bulk.added.place', { n }))).toEqual([
      'Добавлено: 1 место',
      'Добавлено: 2 места',
      'Добавлено: 5 мест',
      'Добавлено: 11 мест',
      'Добавлено: 21 место',
      'Добавлено: 22 места',
      'Добавлено: 25 мест',
    ])
    expect(t('bulk.addCount.character', { n: 25 })).toBe('Добавить 25 персонажей')
  })

  it('format big numbers the Russian way', () => {
    expect(t('trash.daysLeft', { n: 1021 })).toBe('остался 1 021 день')
  })
})

describe('Russian relation words', () => {
  it('follow the other end and never decline links', () => {
    expect(t.role({ type: 'parent' }, { gender: 'female' })).toBe('мать')
    expect(t.role({ type: 'friend' }, { gender: 'female' })).toBe('подруга')
    expect(t.role({ type: 'friend' }, { gender: 'unknown' })).toBe('друг')
    expect(t.role({ type: 'has-member' }, { gender: 'female' })).toBe('состоит в')
    expect(t.scope({ kind: 'from', title: 'Книга 2' })).toBe('с «Книга 2»')
  })
})
