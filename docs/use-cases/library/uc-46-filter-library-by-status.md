# UC-46: See and filter books by reading status

**Module:** `src/ui/Library.svelte`, `src/domain/readingStatus.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** Only books with one status show in the library
**Preconditions:** The library has two or more books or shows

## Main scenario (happy path)

1. The reader opens the library.
2. Each row shows its status: "Book · Paused".
3. Chips show above the list: All, then each status in use, with counts.
4. The reader taps **Paused**.
5. Only paused books show; series keep their headings.

## Alternative scenarios and errors

* **1a. One book only:** No chips; the row still shows its status.
* **4a. The last paused book changes status:** The chip stays with 0; the list is empty.
* **4b. Reader taps All:** Every book shows again.
* **5a. The reader leaves and comes back:** The chip is still chosen.
* **5b. The app is relaunched:** All is chosen again.
* **2a. A book with a year:** The row reads "Book · 1996 · Paused" (UC-49).

## Postconditions

* Statuses do not change here; they are set on the book's screen (UC-34).
