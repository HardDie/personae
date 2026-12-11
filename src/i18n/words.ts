// Relation words: one side of a relation as text, gendered where the language has forms.
import type { Role } from '../domain/relation'
import { wordsTypeOf } from '../domain/relationTypes'
import { CUSTOM_TYPE, type Gender } from '../domain/types'

/** Words for one side of a relation: neutral, plus gendered forms where the language has them. */
export interface Words {
  neutral: string
  female?: string
  male?: string
}

/** Words of each built-in relation type, by type id. */
export type RelationWords = Record<string, Words>

/** Shorthand for dictionaries: w('parent', 'mother', 'father'). */
export const w = (neutral: string, female?: string, male?: string): Words => ({ neutral, female, male })

/** The word for one side, by the gender of the entry it describes. */
export function wordFor(words: Words, gender: Gender): string {
  return (gender === 'female' ? words.female : gender === 'male' ? words.male : undefined) ?? words.neutral
}

/** Picker hint: the gendered forms, e.g. "mother / father"; empty when the neutral word says it. */
export function genderedHint(words: Words): string {
  if (!words.female || !words.male || words.neutral.includes('/')) return ''
  return `${words.female} / ${words.male}`
}

/** The chip word for a role, gendered by the other end. Links are never gendered; unknown types read `related`. */
export function roleWord(words: RelationWords, role: Role, gender: Gender, related: string): string {
  if (role.type === CUSTOM_TYPE) return role.label || related
  const type = wordsTypeOf(role.type)
  const found = type ? words[type] : undefined
  return found ? wordFor(found, gender) : related
}
