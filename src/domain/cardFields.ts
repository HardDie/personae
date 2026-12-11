import type { ListFilter } from './filter'
import { otherNames } from './names'
import type { SortKey } from './sort'
import type { CardField, Entry } from './types'

/** Optional fields in card order. Name, notes, quick notes and relations always show. */
export const CARD_FIELDS: CardField[] = [
  'aliases',
  'summary',
  'status',
  'gender',
  'race',
  'age',
  'occupation',
  'location',
  'tags',
  'firstSeen',
  'appearance',
]

export const CARD_FIELD_LABEL: Record<CardField, string> = {
  aliases: 'Also known as',
  summary: 'Who is it',
  status: 'Status',
  gender: 'Gender',
  race: 'Race / species',
  age: 'Age',
  occupation: 'Occupation',
  location: 'Location',
  tags: 'Tags',
  firstSeen: 'First seen',
  appearance: 'Appearance',
}

/** A new series, and every series made before card fields existed. */
export const DEFAULT_CARD_FIELDS: CardField[] = ['aliases', 'summary']

export function isCardField(value: unknown): value is CardField {
  return CARD_FIELDS.includes(value as CardField)
}

/** Known fields only, in card order, without duplicates. */
export function normalizeCardFields(fields: readonly unknown[]): CardField[] {
  return CARD_FIELDS.filter((f) => fields.includes(f))
}

/** Turns one field on or off. */
export function toggleCardField(fields: readonly CardField[], field: CardField, on: boolean): CardField[] {
  return normalizeCardFields(on ? [...fields, field] : fields.filter((f) => f !== field))
}

/** The filter without parts on hidden fields: a hidden field never filters. */
export function visibleFilter(filter: ListFilter, fields: readonly CardField[]): ListFilter {
  const { tag, status, ...rest } = filter
  return {
    ...rest,
    ...(tag && fields.includes('tags') && { tag }),
    ...(status && fields.includes('status') && { status }),
  }
}

/** Sort keys the series can use: "First seen" needs its field. */
export function visibleSortKeys(keys: readonly SortKey[], fields: readonly CardField[]): SortKey[] {
  return keys.filter((k) => k !== 'firstSeen' || fields.includes('firstSeen'))
}

/** The sort to use: a hidden "First seen" falls back to name. */
export function visibleSort(key: SortKey, fields: readonly CardField[]): SortKey {
  return key === 'firstSeen' && !fields.includes('firstSeen') ? 'name' : key
}

/** Other names for the list line; aliases only when their field is on. */
export function listOtherNames(entry: Entry, shown: string, fields: readonly CardField[]): string[] {
  const names = fields.includes('aliases') ? entry.names : entry.names.filter((n) => n.kind === 'main')
  return otherNames({ ...entry, names }, shown)
}
