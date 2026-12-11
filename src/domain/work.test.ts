import { describe, expect, it } from 'vitest'
import { activeEdition, addEdition, createUniverse, createWork, removeEdition, renameEdition, setActiveEdition } from './work'

describe('createUniverse / createWork', () => {
  it('trims names and starts without editions', () => {
    expect(createUniverse('  Saga ', 5)).toMatchObject({ name: 'Saga', cardFields: ['aliases', 'summary'], createdAt: 5, updatedAt: 5 })
    expect(createWork('u', ' Book ', 'show', 5)).toMatchObject({ universeId: 'u', title: 'Book', type: 'show', editions: [] })
  })

  it('starts as New unless a status is given', () => {
    expect(createWork('u', 'B', 'book').status).toBe('new')
    expect(createWork('u', 'B', 'book', 5, 'reading').status).toBe('reading')
  })
})

describe('editions', () => {
  it('makes the first edition active, keeps it when more are added', () => {
    let w = addEdition(createWork('u', 'B', 'book'), ' English ')
    const first = w.editions[0]
    expect(first.label).toBe('English')
    expect(activeEdition(w)).toEqual(first)
    w = addEdition(w, 'Russian')
    expect(activeEdition(w)).toEqual(first)
  })

  it('renames, switches and removes', () => {
    let w = addEdition(addEdition(createWork('u', 'B', 'book'), 'A'), 'B')
    const [a, b] = w.editions
    w = renameEdition(w, b.id, ' Bee ')
    expect(w.editions[1].label).toBe('Bee')
    w = setActiveEdition(w, b.id)
    expect(w.activeEditionId).toBe(b.id)
    expect(setActiveEdition(w, 'nope').activeEditionId).toBe(b.id)
    w = removeEdition(w, b.id)
    expect(w.editions).toEqual([a])
    expect(w.activeEditionId).toBe(a.id)
    w = removeEdition(w, a.id)
    expect(w.activeEditionId).toBeUndefined()
  })
})
