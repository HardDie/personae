import type { Gender, RelationGroup } from './types'

/** Words for one side of a relation: neutral, plus gendered forms for kinship. */
export interface Words {
  neutral: string
  female?: string
  male?: string
}

/** A built-in relation type. `inverse` is its own id for symmetric types. */
export interface RelationType {
  id: string
  inverse: string
  group: RelationGroup
  words: Words
}

const w = (neutral: string, female?: string, male?: string): Words => ({ neutral, female, male })

/** Pairs [id, words, inverse id, inverse words]; a single side means symmetric. */
type Spec = [string, Words] | [string, Words, string, Words]

const SPECS: Record<RelationGroup, Spec[]> = {
  family: [
    ['parent', w('parent', 'mother', 'father'), 'child', w('child', 'daughter', 'son')],
    ['sibling', w('sibling', 'sister', 'brother')],
    ['spouse', w('spouse', 'wife', 'husband')],
    ['grandparent', w('grandparent', 'grandmother', 'grandfather'), 'grandchild', w('grandchild', 'granddaughter', 'grandson')],
    ['parent-sibling', w('aunt/uncle', 'aunt', 'uncle'), 'sibling-child', w('niece/nephew', 'niece', 'nephew')],
    ['cousin', w('cousin')],
    ['step-parent', w('step-parent', 'stepmother', 'stepfather'), 'step-child', w('step-child', 'stepdaughter', 'stepson')],
    ['parent-in-law', w('parent-in-law', 'mother-in-law', 'father-in-law'), 'child-in-law', w('child-in-law', 'daughter-in-law', 'son-in-law')],
    ['sibling-in-law', w('sibling-in-law', 'sister-in-law', 'brother-in-law')],
  ],
  friendly: [
    ['friend', w('friend')],
    ['ally', w('ally')],
    ['lover', w('lover')],
    ['betrothed', w('betrothed')],
    ['mentor', w('mentor'), 'student', w('student')],
    ['guardian', w('guardian'), 'ward', w('ward')],
  ],
  hostile: [
    ['enemy', w('enemy')],
    ['rival', w('rival')],
    ['killer', w('killer'), 'victim', w('victim')],
  ],
  other: [
    ['colleague', w('colleague')],
    ['master', w('master'), 'servant', w('servant')],
    ['lord', w('lord', 'lady', 'lord'), 'vassal', w('vassal')],
  ],
}

function build(): RelationType[] {
  const out: RelationType[] = []
  for (const [group, specs] of Object.entries(SPECS) as [RelationGroup, Spec[]][]) {
    for (const [id, words, inverseId, inverseWords] of specs) {
      if (inverseId && inverseWords) {
        out.push({ id, inverse: inverseId, group, words }, { id: inverseId, inverse: id, group, words: inverseWords })
      } else {
        out.push({ id, inverse: id, group, words })
      }
    }
  }
  return out
}

/** Every built-in type, in picker order: family, friendly, hostile, other. */
export const RELATION_TYPES: readonly RelationType[] = build()

const BY_ID = new Map(RELATION_TYPES.map((t) => [t.id, t]))

export const GROUP_ORDER: readonly RelationGroup[] = ['family', 'friendly', 'hostile', 'other']

export const GROUP_LABEL: Record<RelationGroup, string> = {
  family: 'Family',
  friendly: 'Friends',
  hostile: 'Foes',
  other: 'Other',
}

/** A built-in type, or undefined for `custom` and for ids from a newer app version. */
export function relationType(id: string): RelationType | undefined {
  return BY_ID.get(id)
}

/** The word for one side, by the gender of the entry it describes. */
export function wordFor(words: Words, gender: Gender): string {
  return (gender === 'female' ? words.female : gender === 'male' ? words.male : undefined) ?? words.neutral
}

/** Picker hint: the gendered forms, e.g. "mother / father"; empty when the neutral word says it. */
export function genderedHint(words: Words): string {
  if (!words.female || !words.male || words.neutral.includes('/')) return ''
  return `${words.female} / ${words.male}`
}
