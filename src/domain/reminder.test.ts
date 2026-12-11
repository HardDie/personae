import { describe, expect, it } from 'vitest'
import { DAY, daysSince, needsBackupReminder } from './reminder'

const now = 100 * DAY

describe('needsBackupReminder', () => {
  it('stays quiet with no data', () => {
    expect(needsBackupReminder({ now })).toBe(false)
  })

  it('stays quiet when nothing changed since the last backup', () => {
    expect(needsBackupReminder({ now, lastBackupAt: now - 50 * DAY, lastChangeAt: now - 60 * DAY })).toBe(false)
  })

  it('reminds when changes are unbacked for 14 days', () => {
    expect(needsBackupReminder({ now, lastBackupAt: now - 14 * DAY, lastChangeAt: now - DAY })).toBe(true)
    expect(needsBackupReminder({ now, lastBackupAt: now - 13 * DAY, lastChangeAt: now - DAY })).toBe(false)
  })

  it('counts from the first record when there was never a backup', () => {
    expect(needsBackupReminder({ now, firstCreatedAt: now - 20 * DAY, lastChangeAt: now })).toBe(true)
    expect(needsBackupReminder({ now, firstCreatedAt: now - 2 * DAY, lastChangeAt: now })).toBe(false)
  })

  it('honours a custom period', () => {
    expect(needsBackupReminder({ now, firstCreatedAt: now - 3 * DAY, lastChangeAt: now, days: 3 })).toBe(true)
  })
})

describe('daysSince', () => {
  it('counts whole days, never below zero', () => {
    expect(daysSince(now - 1000, now)).toBe(0)
    expect(daysSince(now - DAY, now)).toBe(1)
    expect(daysSince(now - 5 * DAY - 10, now)).toBe(5)
    expect(daysSince(now + DAY, now)).toBe(0)
  })
})
