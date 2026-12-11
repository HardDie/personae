export const DAY = 24 * 60 * 60 * 1000

export interface ReminderInput {
  now: number
  /** When the last backup was made, if ever. */
  lastBackupAt?: number
  /** Newest updatedAt among all records, if any. */
  lastChangeAt?: number
  /** Oldest createdAt among all records, if any. */
  firstCreatedAt?: number
  days?: number
}

/**
 * Remind when there are changes not in any backup, and the data has gone
 * unprotected for `days`: since the last backup, or since the first record.
 */
export function needsBackupReminder({ now, lastBackupAt, lastChangeAt, firstCreatedAt, days = 14 }: ReminderInput): boolean {
  if (lastChangeAt === undefined) return false
  if (lastBackupAt !== undefined && lastChangeAt <= lastBackupAt) return false
  const since = lastBackupAt ?? firstCreatedAt ?? lastChangeAt
  return now - since >= days * DAY
}

/** Whole days from `then` to `now`; 0 for today, never negative. The UI says "today", "yesterday", "5 days ago". */
export function daysSince(then: number, now: number): number {
  return Math.max(0, Math.floor((now - then) / DAY))
}
