# UC-39: Switch the language

**Module:** `src/ui/Settings.svelte`, `src/ui/language.ts`, `src/i18n/`
**Status:** Implemented
**Actors:** Reader
**Goal:** The app speaks the reader's language: English or Russian
**Preconditions:** None

## Main scenario (happy path)

1. The browser is set to Russian; the app opens in Russian.
2. The reader opens Настройки (Settings).
3. The Язык (Language) row shows **Система** selected.
4. The reader taps **English**.
5. Every screen turns English at once.
6. The reader closes and opens the app.
7. It opens in English.

## Alternative scenarios and errors

* **1a. Any other browser language:** The app opens in English.
* **4a. Русский:** The app is Russian whatever the browser says.
* **4b. System:** The app follows the browser again.
* **5a. Counts:** Plurals follow the language: 1 день, 2 дня, 5 дней.
* **5b. Numbers and dates:** They follow the app language too.
* **6a. Storage blocked:** The choice lasts until the app closes.
* **6b. Another device:** Each device keeps its own choice.

## Postconditions

* The choice is saved on this device only.
* Backups do not carry it.
* What the reader typed is never translated.
* The app name "Personae" stays the same.
