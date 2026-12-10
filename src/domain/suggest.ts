import type { Entry } from './types'

/** Trimmed, non-blank, unique (case-insensitive, first spelling wins), sorted. */
export function uniqueValues(values: string[]): string[] {
  const seen = new Map<string, string>()
  for (const raw of values) {
    const value = raw.trim()
    const key = value.toLowerCase()
    if (value && !seen.has(key)) seen.set(key, value)
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b))
}

/** Tags already used by live entries, for autocomplete. */
export function tagSuggestions(entries: Entry[]): string[] {
  return uniqueValues(entries.filter((e) => !e.deletedAt).flatMap((e) => e.tags))
}

/** Race / species values already used by live entries, for autocomplete. */
export function raceSuggestions(entries: Entry[]): string[] {
  return uniqueValues(entries.filter((e) => !e.deletedAt).map((e) => e.race))
}
