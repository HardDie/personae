import { describe, expect, it } from 'vitest'
import { KINDS } from '../domain/kinds'
import { RELATION_TYPES } from '../domain/relationTypes'
import type { Dictionary } from './dictionary'
import { en } from './en'
import { createTranslator } from './translator'

const t = createTranslator('en', en)

describe('English dictionary', () => {
  it('has words for every built-in relation type', () => {
    for (const type of RELATION_TYPES) expect(en.relationWords[type.id], type.id).toBeDefined()
  })

  it('has its own summary example per kind', () => {
    const hints = KINDS.map((k) => t(`card.summaryHint.${k}`))
    expect(new Set(hints).size).toBe(KINDS.length)
    expect(t('card.summaryHint.character')).toBe("One line: the innkeeper's daughter")
  })

  it('gives every plural an other form', () => {
    for (const [key, message] of Object.entries(en.messages)) {
      if (typeof message !== 'string') expect(message.other, key).toBeTruthy()
    }
  })
})

describe('createTranslator', () => {
  it('fills placeholders and plurals', () => {
    expect(t('add.named.place', { name: 'Winterfell' })).toBe('Add place “Winterfell”')
    expect(t('bulk.added.place', { n: 1 })).toBe('Added 1 place')
    expect(t('bulk.added.place', { n: 2 })).toBe('Added 2 places')
    expect(t('trash.daysLeft', { n: 1234 })).toBe('1,234 days left')
  })

  it('falls back to English for missing keys and words', () => {
    const partial = { messages: { 'common.add': 'Добавить' }, relationWords: {} } as unknown as Dictionary
    const ru = createTranslator('ru', partial, en)
    expect(ru('common.add')).toBe('Добавить')
    expect(ru('common.undo')).toBe('Undo')
    expect(ru.role({ type: 'parent' }, { gender: 'male' })).toBe('father')
    expect(ru.number(1234)).toBe('1 234')
  })

  it('says how long ago', () => {
    expect(t.daysAgo(0)).toBe('today')
    expect(t.daysAgo(1)).toBe('yesterday')
    expect(t.daysAgo(5)).toBe('5 days ago')
  })

  it('words a relation scope', () => {
    expect(t.scope({ kind: 'none' })).toBe('')
    expect(t.scope({ kind: 'one', title: 'Book 1' })).toBe('Book 1')
    expect(t.scope({ kind: 'range', from: 'Book 1', until: 'Book 3' })).toBe('Book 1 → Book 3')
    expect(t.scope({ kind: 'from', title: 'Book 2' })).toBe('from Book 2')
    expect(t.scope({ kind: 'until', title: 'Book 1' })).toBe('until Book 1')
  })

  it('words relations and falls back for unknown types', () => {
    expect(t.role({ type: 'child' }, { gender: 'male' })).toBe('son')
    expect(t.role({ type: 'pen-pal' }, { gender: 'male' })).toBe('related')
    expect(t.words('member-of').neutral).toBe('member of')
    expect(t.words('nope').neutral).toBe('nope')
  })
})
