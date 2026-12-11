# UC-36: Switch between light and night

**Module:** `src/ui/Settings.svelte`, `src/ui/theme.ts`, `src/domain/theme.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** The app shows the theme the reader wants
**Preconditions:** None

## Main scenario (happy path)

1. The phone is set to dark; the app shows the night theme.
2. The reader opens Settings.
3. The Theme row shows **System** selected.
4. The reader taps **Light**.
5. The app turns light at once, the browser bar too.
6. The reader closes and opens the app.
7. It opens light, with no dark flash.

## Alternative scenarios and errors

* **4a. Night:** The app stays dark whatever the phone says.
* **4b. System:** The app follows the phone again.
  * It switches when the phone switches, while open.
* **6a. Storage blocked:** The choice lasts until the app closes.
* **6b. Another device:** Each device keeps its own choice.

## Postconditions

* The choice is saved on this device only.
* Backups do not carry it.
