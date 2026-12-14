import { newId } from './ids'
import { GROUP_ORDER, relationType } from './relationTypes'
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
 * by group (`order`: family, friends, foes, other, links); then by the other's name.
 * `wordOf` gives the chip word in the UI language.
 */
export function relationsOf(
  meId: Id,
  relations: Relation[],
  entries: Entry[],
  nameOf: (e: Entry) => string,
  wordOf: (role: Role, other: Entry) => string,
  order: readonly RelationGroup[] = GROUP_ORDER,
): RelationView[] {
  const live = new Map(entries.filter((e) => !e.deletedAt).map((e) => [e.id, e]))
  const views: RelationView[] = []
  for (const relation of relations) {
    if (relation.deletedAt || (relation.fromId !== meId && relation.toId !== meId)) continue
    const other = live.get(otherEnd(relation, meId))
    if (!other || other.id === meId) continue
    const role = roleOf(relation, meId)
    views.push({ relation, other, role, word: wordOf(role, other), group: roleGroup(role) })
  }
  return views.sort(
    (a, b) =>
      order.indexOf(a.group) - order.indexOf(b.group) ||
      nameOf(a.other).localeCompare(nameOf(b.other)) ||
      a.word.localeCompare(b.word),
  )
}

/** The role of a group's member on the group's card: the member is "member of" the group. */
export const MEMBER_ROLE = 'member-of'

/** A group card's chips split into its members and everything else. */
export function splitMembers(views: RelationView[]): { members: RelationView[]; rest: RelationView[] } {
  return {
    members: views.filter((v) => v.role.type === MEMBER_ROLE),
    rest: views.filter((v) => v.role.type !== MEMBER_ROLE),
  }
}

/** A relation's scope in a series; the UI turns it into "Book 1 → Book 3", "from Book 2", "until Book 1". */
export type Scope =
  | { kind: 'none' }
  | { kind: 'one'; title: string }
  | { kind: 'range'; from: string; until: string }
  | { kind: 'from'; title: string }
  | { kind: 'until'; title: string }

/** The scope by work titles; `none` when unscoped. Deleted works are ignored. */
export function relationScope(relation: Pick<Relation, 'fromWorkId' | 'untilWorkId'>, works: Work[]): Scope {
  const title = (id?: Id) => (id ? works.find((w) => w.id === id && !w.deletedAt)?.title : undefined)
  const from = title(relation.fromWorkId)
  const until = title(relation.untilWorkId)
  if (from && until) {
    return from === until && relation.fromWorkId === relation.untilWorkId ? { kind: 'one', title: from } : { kind: 'range', from, until }
  }
  if (from) return { kind: 'from', title: from }
  if (until) return { kind: 'until', title: until }
  return { kind: 'none' }
}

/** Custom words already used in the series, for autocomplete. */
export function customWordSuggestions(relations: Relation[]): string[] {
  return uniqueValues(
    relations.filter((r) => !r.deletedAt && r.type === CUSTOM_TYPE).flatMap((r) => [r.label ?? '', r.inverseLabel ?? '']),
  )
}

/**
 * Custom types already used in the series, newest first, ready to pick in one tap.
 * Each pair comes both ways ("liege" and "sworn sword"); symmetric words once.
 */
export function customRoleSuggestions(relations: Relation[]): Role[] {
  const roles: Role[] = []
  const live = relations.filter((r) => !r.deletedAt && r.type === CUSTOM_TYPE).sort((a, b) => b.updatedAt - a.updatedAt)
  for (const r of live) {
    const role = cleanRole({ type: CUSTOM_TYPE, label: r.label, inverseLabel: r.inverseLabel })
    if (!role.label) continue
    const both = role.inverseLabel ? [role, { type: CUSTOM_TYPE, label: role.inverseLabel, inverseLabel: role.label }] : [role]
    for (const next of both) if (!roles.some((known) => sameRole(known, next))) roles.push(next)
  }
  return roles
}

/** "mother" → "Mother", for chips and buttons. */
export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
