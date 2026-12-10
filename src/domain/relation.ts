import { newId } from './ids'
import { GROUP_ORDER, relationType, wordFor } from './relationTypes'
import { uniqueValues } from './suggest'
import { CUSTOM_TYPE, type Entry, type Id, type Relation, type RelationGroup, type Work } from './types'

/**
 * A relation as seen on one card: what the other entry is to "me".
 * Built-in: just the type. Custom: the other's word and, optionally, mine.
 */
export interface Role {
  type: string
  label?: string
  inverseLabel?: string
}

/** The entry on the other end, seen from `meId`. */
export function otherEnd(relation: Relation, meId: Id): Id {
  return relation.fromId === meId ? relation.toId : relation.fromId
}

/** What the other end is to `meId`. Unknown types (newer app) keep their id. */
export function roleOf(relation: Relation, meId: Id): Role {
  const otherIsFrom = relation.fromId !== meId
  if (relation.type === CUSTOM_TYPE) {
    const label = relation.label ?? ''
    const inverse = relation.inverseLabel ?? ''
    return otherIsFrom
      ? { type: CUSTOM_TYPE, label, inverseLabel: inverse }
      : { type: CUSTOM_TYPE, label: inverse || label, inverseLabel: inverse ? label : '' }
  }
  if (otherIsFrom) return { type: relation.type }
  return { type: relationType(relation.type)?.inverse ?? relation.type }
}

/** Trims custom words; an inverse equal to the word means "same both ways". Built-ins drop words. */
export function cleanRole(role: Role): Role {
  if (role.type !== CUSTOM_TYPE) return { type: role.type }
  const label = (role.label ?? '').trim()
  const inverse = (role.inverseLabel ?? '').trim()
  return { type: CUSTOM_TYPE, label, inverseLabel: inverse.toLowerCase() === label.toLowerCase() ? '' : inverse }
}

/** A custom role needs a word; a built-in one needs nothing else. */
export function isCompleteRole(role: Role): boolean {
  return role.type !== CUSTOM_TYPE || !!cleanRole(role).label
}

/** The relation re-oriented so that `otherId` has `role` towards `meId`. Id, note and scope are kept. */
export function withRole(relation: Relation, meId: Id, otherId: Id, role: Role): Relation {
  const { label: _l, inverseLabel: _i, ...rest } = relation
  const clean = cleanRole(role)
  return {
    ...rest,
    fromId: otherId,
    toId: meId,
    type: clean.type,
    ...(clean.type === CUSTOM_TYPE && { label: clean.label, inverseLabel: clean.inverseLabel }),
  }
}

export function createRelation(universeId: Id, meId: Id, otherId: Id, role: Role, now = Date.now()): Relation {
  const base: Relation = { id: newId(), universeId, fromId: otherId, toId: meId, type: role.type, note: '', createdAt: now, updatedAt: now }
  return withRole(base, meId, otherId, role)
}

/** True when two roles say the same thing (custom words compared ignoring case). */
export function sameRole(a: Role, b: Role): boolean {
  if (a.type !== b.type) return false
  if (a.type !== CUSTOM_TYPE) return true
  const ca = cleanRole(a)
  const cb = cleanRole(b)
  const key = (r: Role) => [r.label, r.inverseLabel || r.label].join('\n').toLowerCase()
  return key(ca) === key(cb)
}

/** A live relation that already says the same thing about this pair, if any. */
export function findDuplicate(relations: Relation[], meId: Id, otherId: Id, role: Role): Relation | undefined {
  return relations.find(
    (r) =>
      !r.deletedAt &&
      ((r.fromId === meId && r.toId === otherId) || (r.fromId === otherId && r.toId === meId)) &&
      sameRole(roleOf(r, meId), role),
  )
}

/** The word shown for the other end, gendered by the other end's gender. */
export function roleWord(role: Role, other: Pick<Entry, 'gender'>): string {
  if (role.type === CUSTOM_TYPE) return role.label || 'related'
  const type = relationType(role.type)
  return type ? wordFor(type.words, other.gender) : 'related'
}

export function roleGroup(role: Role): RelationGroup {
  return relationType(role.type)?.group ?? 'other'
}

/** One chip on a card. */
export interface RelationView {
  relation: Relation
  other: Entry
  role: Role
  word: string
  group: RelationGroup
}

/**
 * Live relations of `meId` whose other end is a live entry, as chips:
 * family first, then friends, foes, other; then by the other's name.
 */
export function relationsOf(
  meId: Id,
  relations: Relation[],
  entries: Entry[],
  nameOf: (e: Entry) => string,
): RelationView[] {
  const live = new Map(entries.filter((e) => !e.deletedAt).map((e) => [e.id, e]))
  const views: RelationView[] = []
  for (const relation of relations) {
    if (relation.deletedAt || (relation.fromId !== meId && relation.toId !== meId)) continue
    const other = live.get(otherEnd(relation, meId))
    if (!other || other.id === meId) continue
    const role = roleOf(relation, meId)
    views.push({ relation, other, role, word: roleWord(role, other), group: roleGroup(role) })
  }
  return views.sort(
    (a, b) =>
      GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group) ||
      nameOf(a.other).localeCompare(nameOf(b.other)) ||
      a.word.localeCompare(b.word),
  )
}

/** "Book 1 → Book 3", "from Book 2", "until Book 1"; empty when unscoped. Deleted works are ignored. */
export function scopeLabel(relation: Pick<Relation, 'fromWorkId' | 'untilWorkId'>, works: Work[]): string {
  const title = (id?: Id) => (id ? works.find((w) => w.id === id && !w.deletedAt)?.title : undefined)
  const from = title(relation.fromWorkId)
  const until = title(relation.untilWorkId)
  if (from && until) return from === until && relation.fromWorkId === relation.untilWorkId ? from : `${from} → ${until}`
  if (from) return `from ${from}`
  if (until) return `until ${until}`
  return ''
}

/** Custom words already used in the series, for autocomplete. */
export function customWordSuggestions(relations: Relation[]): string[] {
  return uniqueValues(
    relations.filter((r) => !r.deletedAt && r.type === CUSTOM_TYPE).flatMap((r) => [r.label ?? '', r.inverseLabel ?? '']),
  )
}

/** "mother" → "Mother", for chips and buttons. */
export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
