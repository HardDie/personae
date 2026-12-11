# UC-10: Add a book or TV show

**Module:** `src/ui/Library.svelte`, `src/domain/work.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** A new book or show is in the library
**Preconditions:** Library is open (tap "Reading now" on the home screen)

## Main scenario (happy path)

1. The reader taps **Add book or TV show**.
2. The reader types the title and picks Book or TV show.
3. The reader picks the series in "Shares characters with".
   1. It defaults to "Nothing — new set of characters".
4. The current series has one work, so the app asks for a series name.
   1. It is prefilled with that work's title.
5. "I am reading it now" is checked; the reader taps **Add**.

## Alternative scenarios and errors

* **3a. Reader keeps "Nothing — new set of characters":** A new series of one work is created.
* **4a. Target is already a series:** No series name is asked.
* **5a. Reader unchecks "reading now":** The current work stays.
* **2a. Empty title:** The form does not submit.
* **5b. Status:** Checked gives the work status Reading; unchecked gives New (UC-34).

## Postconditions

* The library groups works of a series under its name.
* Home opens into the new work if it is "reading now".
