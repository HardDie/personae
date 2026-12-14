import { describe, expect, it } from 'vitest'
import {
  createUniverse,
  createWork,
  parseStoryOrder,
  parseYear,
  setStoryOrder,
  setYear,
} from './work'

describe('createUniverse / createWork', () => {
  it('trims names and starts without editions or notes', () => {
    expect(createUniverse('  Saga ', 5)).toMatchObject({ name: 'Saga', cardFields: ['aliases', 'summary'], workOrder: 'release', editions: [], createdAt: 5, updatedAt: 5 })
    expect(createWork('u', ' Book ', 'show', 5)).toMatchObject({ universeId: 'u', title: 'Book', type: 'show', editionIds: [], log: [] })
  })

  it('starts as New unless a status is given', () => {
    expect(createWork('u', 'B', 'book').status).toBe('new')
    expect(createWork('u', 'B', 'book', 5, 'reading').status).toBe('reading')
  })
})

describe('year and story number', () => {
  it('parses a year: whole, 1 to 2100; empty is none', () => {
    expect(parseYear('1996')).toEqual({ ok: true, value: 1996 })
    expect(parseYear(' 2100 ')).toEqual({ ok: true, value: 2100 })
    expect(parseYear('')).toEqual({ ok: true })
    expect(parseYear('   ')).toEqual({ ok: true })
    for (const bad of ['0', '2101', '19.5', '-5', 'abc', '1e3', '19 96']) expect(parseYear(bad).ok).toBe(false)
  })

  it('parses a story number: negative, zero and fractions too; comma as point', () => {
    expect(parseStoryOrder('2')).toEqual({ ok: true, value: 2 })
    expect(parseStoryOrder('0')).toEqual({ ok: true, value: 0 })
    expect(parseStoryOrder('-1')).toEqual({ ok: true, value: -1 })
    expect(parseStoryOrder('1,5')).toEqual({ ok: true, value: 1.5 })
    expect(parseStoryOrder('')).toEqual({ ok: true })
    for (const bad of ['x', '1.', '.5', '10000', '-1000', '1e2']) expect(parseStoryOrder(bad).ok).toBe(false)
  })

  it('sets and clears the year and the number', () => {
    const w = createWork('u', 'B', 'book')
    expect(setYear(w, 1996).year).toBe(1996)
    expect(setYear(setYear(w, 1996), undefined)).not.toHaveProperty('year')
    expect(setStoryOrder(w, 0).storyOrder).toBe(0)
    expect(setStoryOrder(setStoryOrder(w, 3), undefined)).not.toHaveProperty('storyOrder')
  })
})
