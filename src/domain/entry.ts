import { newId } from './ids'
import type { Entry, Id, Name } from './types'

export function createCharacter(universeId: Id, name: string, now = Date.now()): Entry {
  return {
    id: newId(),
    universeId,
    kind: 'character',
    names: [{ value: name.trim(), kind: 'main' }],
    summary: '',
    appearance: '',
    notes: '',
    createdAt: now,
    updatedAt: now,
  }
}

export function mainName(entry: Entry): string {
  return entry.names.find((n) => n.kind === 'main')?.value ?? entry.names[0]?.value ?? ''
}

export function aliases(entry: Entry): string[] {
  return entry.names.filter((n) => n.kind === 'alias').map((n) => n.value)
}

/** Parses "Ned, Lord Stark ,, Eddard" into clean, unique alias values. */
export function parseAliases(text: string): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of text.split(',')) {
    const value = raw.trim()
    const key = value.toLowerCase()
    if (value && !seen.has(key)) {
      seen.add(key)
      out.push(value)
    }
  }
  return out
}

/** Returns new names with the main name and the alias list replaced. Scoped names are kept. */
export function withNames(entry: Entry, main: string, aliasList: string[]): Name[] {
  const scoped = entry.names.filter((n) => n.workId)
  return [
    { value: main.trim(), kind: 'main' },
    ...aliasList.map((value): Name => ({ value, kind: 'alias' })),
    ...scoped,
  ]
}
