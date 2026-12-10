import { describe, expect, it } from 'vitest'
import { markViewed, recentIds } from './recent'

describe('markViewed', () => {
  it('moves the entry to the front with a fresh time', () => {
    const list = markViewed(markViewed([], 'a', 1), 'b', 2)
    expect(markViewed(list, 'a', 3)).toEqual([{ id: 'a', at: 3 }, { id: 'b', at: 2 }])
  })

  it('keeps at most the given number', () => {
    let list = markViewed([], 'a', 1, 2)
    list = markViewed(list, 'b', 2, 2)
    list = markViewed(list, 'c', 3, 2)
    expect(list.map((v) => v.id)).toEqual(['c', 'b'])
  })
})

describe('recentIds', () => {
  it('returns the newest live ids up to the count', () => {
    const list = ['a', 'b', 'c', 'd'].reduce((l, id, i) => markViewed(l, id, i), [] as ReturnType<typeof markViewed>)
    expect(recentIds(list, new Set(['a', 'b', 'd']), 2)).toEqual(['d', 'b'])
  })
})
