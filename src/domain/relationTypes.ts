import type { EntryKind, RelationGroup } from './types'

/** A built-in relation type. `inverse` is its own id for symmetric types. Words live in `src/i18n`. */
export interface RelationType {
  id: string
  inverse: string
  group: RelationGroup
}

/** [id, inverse id]; a single id means symmetric. */
type Spec = [string] | [string, string]

const SPECS: Record<RelationGroup, Spec[]> = {
  family: [
    ['parent', 'child'],
    ['sibling'],
    ['spouse'],
    ['grandparent', 'grandchild'],
    ['parent-sibling', 'sibling-child'],
    ['cousin'],
    ['step-parent', 'step-child'],
    ['parent-in-law', 'child-in-law'],
    ['sibling-in-law'],
  ],
  friendly: [['friend'], ['ally'], ['lover'], ['betrothed'], ['mentor', 'student'], ['guardian', 'ward']],
  hostile: [['enemy'], ['rival'], ['killer', 'victim']],
  other: [['colleague'], ['master', 'servant'], ['lord', 'vassal']],
  // "from is <word> to": Arya is member of House Stark. Chips show the card's own side.
  link: [
    ['member-of', 'has-member'],
    ['lives-in', 'home-of'],
    ['owns', 'owned-by'],
    ['located-in', 'contains'],
  ],
}

function build(): RelationType[] {
  const out: RelationType[] = []
  for (const [group, specs] of Object.entries(SPECS) as [RelationGroup, Spec[]][]) {
    for (const [id, inverseId] of specs) {
      if (inverseId) out.push({ id, inverse: inverseId, group }, { id: inverseId, inverse: id, group })
      else out.push({ id, inverse: id, group })
    }
  }
  return out
}

/** Every built-in type, in picker order: family, friendly, hostile, other, link. */
export const RELATION_TYPES: readonly RelationType[] = build()

const BY_ID = new Map(RELATION_TYPES.map((t) => [t.id, t]))

export const GROUP_ORDER: readonly RelationGroup[] = ['family', 'friendly', 'hostile', 'other', 'link']

/** Picker and chip order for a card: links first on places, groups, items and terms. */
export function groupOrderFor(kind: EntryKind): RelationGroup[] {
  return kind === 'character' ? [...GROUP_ORDER] : ['link', ...GROUP_ORDER.filter((g) => g !== 'link')]
}

/** A built-in type, or undefined for `custom` and for ids from a newer app version. */
export function relationType(id: string): RelationType | undefined {
  return BY_ID.get(id)
}

/**
 * The type whose words are shown for a role (what the other end is to the card).
 * Kinship and the like describe the other end: "Mother · Catelyn".
 * Links describe the card's own side: "Member of · House Stark".
 */
export function wordsTypeOf(roleType: string): string | undefined {
  const type = relationType(roleType)
  if (!type) return undefined
  return type.group === 'link' ? type.inverse : type.id
}

/** One picker button or editor option: the role to store and the type whose words show. */
export interface TypeChoice {
  role: string
  wordsType: string
}

/** Choices of one group, in catalog order. A link button stores the reverse role. */
export function typeChoices(group: RelationGroup): TypeChoice[] {
  return RELATION_TYPES.filter((t) => t.group === group).map((t) => ({
    role: group === 'link' ? t.inverse : t.id,
    wordsType: t.id,
  }))
}

/** Kind of an entry added from the picker: what the other end is likely to be. */
const NEW_ENTRY_KIND: Record<string, EntryKind> = {
  'has-member': 'group',
  'home-of': 'place',
  'owned-by': 'item',
  contains: 'place',
  'located-in': 'place',
}

/** The kind for a new entry that gets `roleType` towards the card; people by default. */
export function kindForNewEntry(roleType: string): EntryKind {
  return NEW_ENTRY_KIND[roleType] ?? 'character'
}
