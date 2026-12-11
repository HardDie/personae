import { describe, expect, it } from 'vitest'
import { joinWorkNotes, normalizeWorkNotes } from './workNotes'

describe('normalizeWorkNotes', () => {
  it('gives none for missing or broken values', () => {
    expect(normalizeWorkNotes(undefined)).toEqual({})
    expect(normalizeWorkNotes(null)).toEqual({})
    expect(normalizeWorkNotes(['a'])).toEqual({})
    expect(normalizeWorkNotes('note')).toEqual({})
  })

  it('keeps string notes as typed, drops blank and non-string ones', () => {
    expect(normalizeWorkNotes({ w1: 'scared girl ', w2: '', w3: 7, w4: '  \n' })).toEqual({ w1: 'scared girl ' })
  })
})

describe('joinWorkNotes', () => {
  it('fills books only one side has', () => {
    expect(joinWorkNotes({ w1: 'a' }, { w2: 'b' })).toEqual({ w1: 'a', w2: 'b' })
  })

  it('keeps both different notes of one book, the kept one first', () => {
    expect(joinWorkNotes({ w1: 'scared girl' }, { w1: 'runs away' })).toEqual({ w1: 'scared girl\n\nruns away' })
  })

  it('does not repeat the same note', () => {
    expect(joinWorkNotes({ w1: 'scared girl' }, { w1: 'scared girl ' })).toEqual({ w1: 'scared girl' })
  })
})
