# UC-27: Add the first book

**Module:** `src/ui/Home.svelte`, `src/ui/Library.svelte`
**Status:** Implemented
**Actors:** Reader
**Goal:** The library holds the book or show the reader is on
**Preconditions:** The library has no live work (first launch)

## Main scenario (happy path)

1. The reader opens the app.
2. Home shows a welcome screen, not the character list.
3. The reader taps **Add book or TV show**.
4. The library opens with the add form already open.
   1. "Shares characters with" is hidden; there is nothing to share with.
5. The reader types the title and taps **Add** (UC-10).
6. Home opens on the new work, ready for the first character.

## Alternative scenarios and errors

* **3a. Reader taps "Restore a backup":** Settings opens; import as in UC-07.
* **5a. Reader taps Cancel:** The form closes; **Add book or TV show** stays.
* **1a. The last work was deleted (UC-15):** The same welcome screen shows.

## Postconditions

* One series with one work exists and is "reading now".
