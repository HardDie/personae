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

/** "today", "yesterday", "5 days ago". */
export function daysAgo(then: number, now: number): string {
  const days = Math.floor((now - then) / DAY)
  if (days <= 0) return 'today'
  if (days === 1) return 'yesterday'
  return `${days} days ago`
}
