// Transliteration-tolerant "skeleton" of a name: Cyrillic becomes Latin, and
// spellings that differ between translations fold together, so "Джон" and
// "Jon", "Тирион" and "Tyrion", "Эддард" and "Eddard" compare equal.
import { normalize } from './normalize'

const CYRILLIC: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ж: 'zh', з: 'z', и: 'i', й: 'i',
  к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u',
  ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'i', ь: '', э: 'e',
  ю: 'iu', я: 'ia', і: 'i', ї: 'i', є: 'e', ґ: 'g',
}

/** Cyrillic letters to Latin; other characters stay. Expects normalized text. */
export function toLatin(text: string): string {
  let out = ''
  for (const ch of text) out += CYRILLIC[ch] ?? ch
  return out
}

// Order matters: longer patterns first.
const FOLDS: [RegExp, string][] = [
  [/dzh|dj/g, 'j'],
  [/kh/g, 'h'],
  [/ph/g, 'f'],
  [/ck|q/g, 'k'],
  [/x/g, 'ks'],
  [/tz|cz/g, 'ts'],
  [/sch/g, 'sh'],
  [/w/g, 'v'],
  [/[jy]/g, 'i'],
  [/(.)\1+/g, '$1'],
]

/** Latin skeleton: transliterated, folded, double letters collapsed. */
export function skeleton(text: string): string {
  let s = toLatin(normalize(text))
  for (const [pattern, to] of FOLDS) s = s.replace(pattern, to)
  return s
}
