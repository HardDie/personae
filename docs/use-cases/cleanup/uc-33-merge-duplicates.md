# UC-33: Merge duplicates

**Module:** `src/ui/MergePicker.svelte`, `src/domain/combine.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** "Stranger" turns out to be Jon; one card holds everything
**Preconditions:** Both entries are in the same series

## Main scenario (happy path)

1. On Stranger's card, the reader taps **Merge into…**.
2. A list of the series opens with a search field.
3. The reader picks Jon.
4. Both have a different "Who is it"; a merge screen opens.
5. It lists only such fields, each with Jon's and Stranger's value.
6. Jon's value is picked; the reader picks Stranger's instead.
7. The reader taps **Merge**.
8. Jon's card opens; a toast says "Merged into “Jon”" with **Undo**.
9. "Stranger" is now one of Jon's other names.
10. Stranger's relations and quick notes are on Jon's card.

## Alternative scenarios and errors

* **4a. No conflicts:** The merge happens at once; step 8 follows.
* **5a. Notes or appearance differ:** A third choice "Both, joined".
* **6a. Reader taps Back:** The list opens again; nothing changed.
* **8a. Reader taps Undo:** Both entries are as before; Stranger's card opens.
* **10a. A relation between the two:** It is removed.
* **10b. Same relation on both:** Only one is kept.

## Postconditions

* Stranger is soft-deleted with `mergedIntoId` and not in Trash.
* Empty fields of Jon are filled; tags and works are joined.
* The earlier "first seen" is kept.
