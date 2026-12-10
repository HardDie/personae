import { describe, expect, it } from 'vitest'
import { mergeRecords } from './merge'
import type { Meta } from './types'

const r = (id: string, updatedAt: number, extra: Partial<Meta> = {}): Meta => ({ id, createdAt: 0, updatedAt, ...extra })

describe('mergeRecords', () => {
  it('adds new records, takes newer ones, keeps older or equal local ones', () => {
    const local = [r('a', 5), r('b', 5), r('c', 5)]
    const incoming = [r('a', 9), r('b', 5), r('c', 1), r('d', 3)]
    const result = mergeRecords(local, incoming)
    expect(result.toPut.map((x) => x.id)).toEqual(['a', 'd'])
    expect(result).toMatchObject({ added: 1, updated: 1, unchanged: 2 })
  })

  it('carries a newer delete over', () => {
    const result = mergeRecords([r('a', 5)], [r('a', 6, { deletedAt: 6 })])
    expect(result.toPut).toEqual([r('a', 6, { deletedAt: 6 })])
  })

  it('keeps a newer local edit over an older remote delete', () => {
    expect(mergeRecords([r('a', 9)], [r('a', 6, { deletedAt: 6 })]).toPut).toEqual([])
  })
})
