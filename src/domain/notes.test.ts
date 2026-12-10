import { describe, expect, it } from 'vitest'
import { addNote, editNote, newestFirst } from './notes'

describe('addNote', () => {
  it('appends a trimmed note with work and place', () => {
    const log = addNote([], '  Has a sister  ', ' p. 212 ', 'w', 5)
    expect(log).toHaveLength(1)
    expect(log[0]).toMatchObject({ text: 'Has a sister', place: 'p. 212', workId: 'w', createdAt: 5 })
    expect(log[0].id).toMatch(/[0-9a-f-]{36}/)
  })

  it('drops a blank place and a missing work', () => {
    const [item] = addNote([], 'Text', '  ')
    expect(item).not.toHaveProperty('place')
    expect(item).not.toHaveProperty('workId')
  })

  it('ignores blank text', () => {
    const log = addNote([], 'A', '', undefined, 1)
    expect(addNote(log, '   ')).toBe(log)
  })
})

describe('editNote', () => {
  const log = addNote(addNote([], 'A', 'p. 1', 'w', 1), 'B', '', 'w', 2)

  it('changes the text and keeps the rest', () => {
    const edited = editNote(log, log[0].id, ' A2 ')
    expect(edited[0]).toEqual({ ...log[0], text: 'A2' })
    expect(edited[1]).toBe(log[1])
  })

  it('removes a note when the text is cleared', () => {
    expect(editNote(log, log[0].id, '  ').map((n) => n.text)).toEqual(['B'])
  })
})

describe('newestFirst', () => {
  it('sorts by creation time, newest first, without changing the input', () => {
    const log = addNote(addNote([], 'old', '', undefined, 1), 'new', '', undefined, 2)
    expect(newestFirst(log).map((n) => n.text)).toEqual(['new', 'old'])
    expect(log.map((n) => n.text)).toEqual(['old', 'new'])
  })
})
