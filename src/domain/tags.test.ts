import { describe, expect, it } from 'vitest'
import { addTag, removeTag } from './tags'

describe('addTag', () => {
  it('adds a trimmed tag', () => {
    expect(addTag(['main'], '  House Stark ')).toEqual(['main', 'House Stark'])
  })

  it('skips blank and case-insensitive duplicates', () => {
    const tags = ['Main']
    expect(addTag(tags, ' ')).toBe(tags)
    expect(addTag(tags, 'main')).toBe(tags)
  })
})

describe('removeTag', () => {
  it('removes the exact tag', () => {
    expect(removeTag(['a', 'b'], 'a')).toEqual(['b'])
  })
})
