# 16. UI language and the i18n layer

* **Status:** Accepted
* **Date:** 2026-12-11
* **Authors:** @HardDie

---

## Context

1. The UI should come in Russian too (ideas 9.5, roadmap Phase 10).
2. All text was hard-coded English.
   1. About 350 strings in 15 Svelte files.
   2. Label tables in `src/domain/`: kinds, fields, statuses, relation words.
   3. Sentences built in domain code: "5 days ago", "from Book 2".
3. Plurals were `n === 1 ? one : many`.
   1. Russian has three forms: 1 день, 2 дня, 5 дней.
4. Dates used the browser locale, not the app language.
5. Principle: few dependencies; domain never imports UI.

## Considered options

1. **Hand-rolled `t()` with typed keys**
   1. Won. About 100 lines; no dependency.
   2. `Intl.PluralRules` and `Intl.NumberFormat` do the hard part.
2. **svelte-i18n or i18next**
   1. Lost. Extra runtime and ICU parser for two languages.
3. **Paraglide (compiled messages)**
   1. Lost. Build plugin and code generation; more than needed.
4. **Words stay in domain, with a language argument**
   1. Lost. Domain would carry UI text in every language.

## Decision

Use option 1.

1. Modules in `src/i18n/`.
   1. `format.ts`: placeholders, plurals, numbers, dates; pure.
   2. `en.ts`: English messages and relation words; the key source.
   3. `translator.ts`: `t(key, params)` plus helpers.
   4. `index.ts`: `lang` store and the derived `t` store.
2. Messages.
   1. Flat keys by screen: `settings.title`, `card.delete.place`.
   2. `{name}` placeholders; numbers get the language's style.
   3. A plural is an object of `Intl.PluralRules` forms, picked by `n`.
   4. `MessageKey` is typed; a wrong key fails `npm run check`.
3. One key per kind where grammar differs.
   1. "Add 3 places" is `bulk.addCount.place`, not word glue.
   2. Russian needs gender and case per noun.
4. Components call `$t('key')`.
   1. Helpers: `$t.role`, `$t.words`, `$t.scope`, `$t.daysAgo`.
   2. Also `$t.number` and `$t.dateTime` in the UI language.
5. Domain keeps ids, codes and numbers.
   1. Relation types hold ids only; words are per language.
   2. `relationsOf` takes a `wordOf` function, like `nameOf`.
   3. `daysSince`, `relationScope`, `BackupError.problem` replace sentences.
6. A missing key or word falls back to English.
7. `<html lang>` follows the `lang` store.
8. Languages: English (`en.ts`) and Russian (`ru.ts`).
   1. `ru.ts` is typed `Record<MessageKey, Message>`: no missing or extra key.
   2. A unit test checks empty texts, placeholders and all plural forms.
9. e2e tests pin `locale: 'en-US'`; they read English text.
   1. `e2e/i18n.spec.ts` covers Russian; a11y audits two Russian screens.
10. The language choice: System, English or Русский.
    1. System: Russian if `navigator.language` starts with `ru`, else English.
    2. Per device in `localStorage` (`personae-lang`), like the theme.
    3. The inline script in `index.html` sets `<html lang>` before first paint.
    4. Rules in `src/domain/language.ts`; `src/ui/language.ts` applies them.
11. Russian wording.
    1. Sentences never decline a name: "Удалено: «Арья»".
    2. Relation words follow the other end's gender where Russian has forms.
    3. Links are short phrases read from the card: "Живёт в · Винтерфелл".
    4. Language names stay in their own language: English, Русский.

## Consequences

### Positive

1. Another language is one dictionary file.
2. Plurals and numbers are right in any language `Intl` knows.
3. Typed keys catch typos at check time.

### Negative and risks

1. Sentences with a link are split into keys around it.
   1. A translator must keep the pieces in order.
2. Per-kind keys repeat English text five times.
3. User data is not translated: custom words, titles, tags.

### Neutral

1. Visible changes: "Find or add an item"; "with 1 character".
2. Numbers of 1,000 and more now show a separator.
3. Backup dates follow the app language, not the browser.
4. The app name "Personae" and the manifest stay English.
