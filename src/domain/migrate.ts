import { DEFAULT_CARD_FIELDS, normalizeCardFields } from './cardFields'
import { normalizeKind } from './kinds'
import { isWorkOrder } from './library'
import { isReadingStatus } from './readingStatus'
import { normalizeWorkNotes } from './workNotes'
import type { Edition, Entry, Id, Name, NoteItem, Universe, Work } from './types'

/**
 * Data written before Phase 2 lacks editions; before Phase 6b, reading status; before Phase 18, notes.
 * Before Phase 19 editions sat on the work (`editions`); now the series holds them.
 */
type OldWork = Omit<Work, 'editionIds' | 'status' | 'year' | 'storyOrder' | 'log'> & {
  editions?: Edition[]
  editionIds?: Id[]
  status?: unknown
  year?: unknown
  storyOrder?: unknown
  log?: unknown
}

const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)

/** Fields added after v1: Phase 2 (workIds), Phase 3 (structured fields, tags, quick notes), Phase 13 (workNotes). */
type AddedEntryFields = 'workIds' | 'workNotes' | 'gender' | 'race' | 'age' | 'occupation' | 'location' | 'status' | 'tags' | 'log'
type OldEntry = Omit<Entry, AddedEntryFields> & Partial<Pick<Entry, Exclude<AddedEntryFields, 'workNotes'>>> & { workNotes?: unknown }

/** Data written before Phase 4b lacks card fields; before Phase 16, the work order; before Phase 19, editions. */
type OldUniverse = Omit<Universe, 'cardFields' | 'workOrder' | 'editions'> & { cardFields?: unknown[]; workOrder?: unknown; editions?: unknown }

/**
 * Fills card fields, the work order and editions. `updatedAt` is kept.
 * Older series get the default card fields, the `release` order and no editions.
 * Editions of older works move here in `moveEditionsToSeries`.
 */
export function upgradeUniverse(universe: OldUniverse): Universe {
  const fields = Array.isArray(universe.cardFields) ? normalizeCardFields(universe.cardFields) : [...DEFAULT_CARD_FIELDS]
  return {
    ...universe,
    cardFields: fields,
    workOrder: isWorkOrder(universe.workOrder) ? universe.workOrder : 'release',
    editions: Array.isArray(universe.editions) ? (universe.editions as Edition[]) : [],
  }
}

/**
 * Fills edition ids, reading status and notes. `updatedAt` is kept.
 * An old `editions` list stays for `moveEditionsToSeries`.
 * A missing or unknown status becomes `new`; see `readingAfterUpgrade` for the one that reads.
 * Year and story number stay optional; a value that is not a number is dropped.
 * A work without a notes list gets an empty one.
 */
export function upgradeWork(work: OldWork): Work {
  const { year, storyOrder, log, ...rest } = work
  return {
    ...rest,
    editionIds: Array.isArray(work.editionIds) ? work.editionIds : [],
    status: isReadingStatus(work.status) ? work.status : 'new',
    log: Array.isArray(log) ? (log as NoteItem[]) : [],
    ...(finite(year) && { year }),
    ...(finite(storyOrder) && { storyOrder }),
  }
}

/**
 * Fills fields that older data lacks. `updatedAt` is kept.
 * An entry without appearances appears in every live work of its universe (there was only one).
 * An unknown kind (newer app) becomes `term`.
 */
export function upgradeEntry(entry: OldEntry, works: OldWork[]): Entry {
  const workIds =
    entry.workIds ?? works.filter((w) => w.universeId === entry.universeId && !w.deletedAt).map((w) => w.id)
  return {
    ...entry,
    kind: normalizeKind(entry.kind),
    workIds,
    workNotes: normalizeWorkNotes(entry.workNotes),
    gender: entry.gender ?? 'unknown',
    race: entry.race ?? '',
    age: entry.age ?? '',
    occupation: entry.occupation ?? '',
    location: entry.location ?? '',
    status: entry.status ?? 'unknown',
    tags: entry.tags ?? [],
    log: entry.log ?? [],
  }
}

/** A name as written before Phase 19: edition names also carried their work. */
type OldName = Name & { workId?: Id }

/** Records that `moveEditionsToSeries` reads; works may still carry `editions`. */
export interface EditionData {
  universes: Universe[]
  works: (Work & { editions?: Edition[] })[]
  entries: Entry[]
}

/**
 * Moves editions from works to their series (Phase 19). `updatedAt` is kept.
 * Safe to run on data that is already moved.
 *
 * 1. Within a series, editions with the same label (trimmed, any case) become one.
 *    It keeps the id and label of the oldest book's edition (by `createdAt`).
 * 2. A work keeps its editions as ids; its active edition stays active.
 * 3. Edition names drop their work and point to the series edition.
 *    Several names for one merged edition: the newest book's name wins.
 *    The others become global aliases, so search still finds them.
 *    Names equal to one already kept (any case) are dropped.
 */
export function moveEditionsToSeries(data: EditionData): { universes: Universe[]; works: Work[]; entries: Entry[] } {
  const editionsOf = new Map<Id, Edition[]>(data.universes.map((u) => [u.id, [...(u.editions ?? [])]]))
  /** Old per-work edition id to series edition id. */
  const seriesId = new Map<Id, Id>()
  for (const work of [...data.works].sort((a, b) => a.createdAt - b.createdAt)) {
    let list = editionsOf.get(work.universeId)
    if (!list) editionsOf.set(work.universeId, (list = []))
    for (const old of work.editions ?? []) {
      const same = list.find((e) => e.id === old.id || e.label.trim().toLowerCase() === old.label.trim().toLowerCase())
      if (same) seriesId.set(old.id, same.id)
      else {
        list.push({ id: old.id, label: old.label.trim() })
        seriesId.set(old.id, old.id)
      }
    }
  }
  const mapId = (id: Id) => seriesId.get(id) ?? id

  const works = data.works.map((w): Work => {
    if (!w.editions) return w
    const { editions, activeEditionId, ...rest } = w
    const editionIds = [...new Set([...(rest.editionIds ?? []), ...editions.map((e) => mapId(e.id))])]
    const active = activeEditionId && editionIds.includes(mapId(activeEditionId)) ? mapId(activeEditionId) : undefined
    return active ? { ...rest, editionIds, activeEditionId: active } : { ...rest, editionIds }
  })

  const createdAt = new Map(data.works.map((w) => [w.id, w.createdAt]))
  const entries = data.entries.map((e) => moveEntryNames(e, mapId, (workId) => (workId ? (createdAt.get(workId) ?? -Infinity) : -Infinity)))

  const universes = data.universes.map((u) => ({ ...u, editions: editionsOf.get(u.id) ?? [] }))
  return { universes, works, entries }
}

function moveEntryNames(entry: Entry, mapId: (id: Id) => Id, rank: (workId: Id | undefined) => number): Entry {
  const names = entry.names as OldName[]
  if (!names.some((n) => n.editionId && (n.workId !== undefined || mapId(n.editionId) !== n.editionId))) return entry
  const plain: Name[] = []
  /** Edition main names per series edition, with the book they came from. */
  const groups = new Map<Id, { value: string; rank: number }[]>()
  for (const { workId, ...name } of names) {
    if (!name.editionId) plain.push(name)
    else if (name.kind !== 'main') plain.push({ ...name, editionId: mapId(name.editionId) })
    else {
      const id = mapId(name.editionId)
      groups.set(id, [...(groups.get(id) ?? []), { value: name.value, rank: rank(workId) }])
    }
  }
  const out = [...plain]
  const losers: string[] = []
  for (const [editionId, group] of groups) {
    // The newest book wins; on a tie, the later name.
    const winner = group.reduce((best, n) => (n.rank >= best.rank ? n : best))
    out.push({ value: winner.value, kind: 'main', editionId })
    losers.push(...group.filter((n) => n !== winner).map((n) => n.value))
  }
  const taken = (value: string) => out.some((n) => n.value.toLowerCase() === value.toLowerCase())
  for (const value of losers) if (!taken(value)) out.push({ value, kind: 'alias' })
  return { ...entry, names: out }
}
