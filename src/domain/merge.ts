import type { Meta } from './types'

export interface MergeResult<T> {
  /** Records to write: new ones and newer versions of existing ones. */
  toPut: T[]
  added: number
  updated: number
  unchanged: number
}

/** Merges by id: a record wins when it is new or its updatedAt is newer. */
export function mergeRecords<T extends Meta>(local: T[], incoming: T[]): MergeResult<T> {
  const byId = new Map(local.map((r) => [r.id, r]))
  const result: MergeResult<T> = { toPut: [], added: 0, updated: 0, unchanged: 0 }
  for (const record of incoming) {
    const current = byId.get(record.id)
    if (!current) {
      result.toPut.push(record)
      result.added++
    } else if (record.updatedAt > current.updatedAt) {
      result.toPut.push(record)
      result.updated++
    } else {
      result.unchanged++
    }
  }
  return result
}
