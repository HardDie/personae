# Use cases

| ID | Name | Module | Status | File |
|----|------|--------|--------|------|
| UC-01 | Install the app | `src/pwa`, `src/ui/InstallBanner.svelte` | Implemented | [uc-01](install/uc-01-install-app.md) |
| UC-02 | Update the app | `src/pwa/update.ts` | Implemented | [uc-02](install/uc-02-update-app.md) |
| UC-03 | Find or add a character | `src/ui/Home.svelte`, `src/domain/search.ts` | Implemented | [uc-03](characters/uc-03-find-or-add-character.md) |
| UC-04 | Edit a character | `src/ui/EntryCard.svelte` | Implemented | [uc-04](characters/uc-04-edit-character.md) |
| UC-05 | Delete a character with undo | `src/ui/EntryCard.svelte`, `src/storage/repo.ts` | Implemented | [uc-05](characters/uc-05-delete-character.md) |
| UC-06 | Back up data | `src/ui/Settings.svelte`, `src/domain/backup.ts` | Implemented | [uc-06](backup/uc-06-back-up-data.md) |
| UC-07 | Import a backup | `src/ui/Settings.svelte`, `src/domain/merge.ts` | Implemented | [uc-07](backup/uc-07-import-backup.md) |
| UC-08 | Backup reminder | `src/ui/BackupReminder.svelte`, `src/domain/reminder.ts` | Implemented | [uc-08](backup/uc-08-backup-reminder.md) |
| UC-09 | Check storage and updates | `src/ui/Settings.svelte` | Implemented | [uc-09](install/uc-09-check-storage-and-updates.md) |
| UC-10 | Add a book or TV show | `src/ui/Library.svelte` | Implemented | [uc-10](library/uc-10-add-work.md) |
| UC-11 | Switch what I am reading | `src/ui/WorkCard.svelte`, `src/ui/Home.svelte` | Implemented | [uc-11](library/uc-11-switch-reading-now.md) |
| UC-12 | Manage editions | `src/ui/WorkCard.svelte`, `src/domain/editions.ts` | Implemented | [uc-12](library/uc-12-manage-editions.md) |
| UC-13 | Name a character per edition | `src/ui/EntryCard.svelte`, `src/domain/names.ts` | Implemented | [uc-13](characters/uc-13-name-per-edition.md) |
| UC-14 | Mark where a character appears | `src/ui/EntryCard.svelte`, `src/ui/Home.svelte` | Implemented | [uc-14](characters/uc-14-appearances.md) |
| UC-15 | Delete a book or TV show | `src/ui/WorkCard.svelte`, `src/storage/repo.ts` | Implemented | [uc-15](library/uc-15-delete-work.md) |
| UC-16 | Add a quick note while reading | `src/ui/EntryCard.svelte`, `src/domain/notes.ts` | Implemented | [uc-16](characters/uc-16-quick-note.md) |
| UC-17 | Fill in character details and tags | `src/ui/EntryCard.svelte`, `src/domain/tags.ts` | Implemented | [uc-17](characters/uc-17-character-details.md) |
| UC-18 | First seen marker | `src/ui/Home.svelte`, `src/ui/EntryCard.svelte` | Implemented | [uc-18](characters/uc-18-first-seen.md) |
| UC-19 | Filter and sort the list | `src/ui/Home.svelte`, `src/domain/filter.ts`, `src/domain/sort.ts` | Implemented | [uc-19](characters/uc-19-filter-and-sort.md) |
| UC-20 | Recently viewed characters | `src/ui/Home.svelte`, `src/domain/recent.ts` | Implemented | [uc-20](characters/uc-20-recently-viewed.md) |
| UC-21 | Add many characters at once | `src/ui/BulkAdd.svelte`, `src/domain/bulk.ts` | Implemented | [uc-21](characters/uc-21-bulk-add.md) |
| UC-22 | Find a name with typos or in another alphabet | `src/domain/search.ts`, `src/domain/translit.ts` | Implemented | [uc-22](characters/uc-22-forgiving-search.md) |
| UC-23 | Relate two characters | `src/ui/RelationPicker.svelte`, `src/domain/relation.ts` | Implemented | [uc-23](relations/uc-23-relate-characters.md) |
| UC-24 | Edit or remove a relation | `src/ui/RelationChips.svelte`, `src/domain/relation.ts` | Implemented | [uc-24](relations/uc-24-edit-relation.md) |
| UC-25 | Use a custom relation type | `src/ui/RelationPicker.svelte`, `src/domain/relation.ts` | Implemented | [uc-25](relations/uc-25-custom-relation-type.md) |
| UC-26 | Choose card fields for a series | `src/ui/WorkCard.svelte`, `src/domain/cardFields.ts` | Implemented | [uc-26](library/uc-26-card-fields.md) |
| UC-27 | Add the first book | `src/ui/Home.svelte`, `src/ui/Library.svelte` | Implemented | [uc-27](library/uc-27-first-book.md) |
| UC-28 | Track places, groups, items and terms | `src/ui/Home.svelte`, `src/ui/EntryCard.svelte`, `src/domain/kinds.ts` | Implemented | [uc-28](terms/uc-28-places-groups-items.md) |
| UC-29 | Link a character to a place, group or item | `src/ui/RelationPicker.svelte`, `src/domain/relationTypes.ts` | Implemented | [uc-29](relations/uc-29-link-entries.md) |
| UC-30 | See and add the members of a group | `src/ui/RelationChips.svelte`, `src/domain/relation.ts` | Implemented | [uc-30](relations/uc-30-group-members.md) |
| UC-31 | Pick a book from the library | `src/ui/Library.svelte` | Implemented | [uc-31](library/uc-31-pick-book-from-library.md) |
| UC-32 | Restore from Trash | `src/ui/Trash.svelte`, `src/domain/trash.ts` | Implemented | [uc-32](cleanup/uc-32-restore-from-trash.md) |
| UC-33 | Merge duplicates | `src/ui/MergePicker.svelte`, `src/domain/combine.ts` | Implemented | [uc-33](cleanup/uc-33-merge-duplicates.md) |
| UC-34 | Set the reading status of a book | `src/ui/WorkCard.svelte`, `src/domain/readingStatus.ts` | Implemented | [uc-34](library/uc-34-set-reading-status.md) |
| UC-35 | Choose the book on launch | `src/ui/App.svelte`, `src/ui/ReadingPicker.svelte` | Implemented | [uc-35](library/uc-35-pick-on-launch.md) |
| UC-36 | Switch between light and night | `src/ui/Settings.svelte`, `src/domain/theme.ts` | Implemented | [uc-36](look/uc-36-switch-theme.md) |
| UC-37 | Reading mode | `src/ui/Home.svelte`, `src/ui/readingMode.ts` | Implemented | [uc-37](look/uc-37-reading-mode.md) |
| UC-38 | Keep the screen awake | `src/ui/Settings.svelte`, `src/ui/App.svelte`, `src/pwa/wakeLock.ts` | Implemented | [uc-38](look/uc-38-keep-screen-awake.md) |
| UC-39 | Switch the language | `src/ui/Settings.svelte`, `src/ui/language.ts` | Implemented | [uc-39](look/uc-39-switch-language.md) |
| UC-40 | See an entry's relations as a graph | `src/ui/GraphScreen.svelte`, `src/domain/graph.ts` | Implemented | [uc-40](graphs/uc-40-local-graph.md) |
| UC-41 | See a character's family tree | `src/ui/GraphScreen.svelte`, `src/domain/familyTree.ts` | Implemented | [uc-41](graphs/uc-41-family-tree.md) |
| UC-42 | See the whole series as a graph | `src/ui/SeriesGraph.svelte`, `src/domain/universeGraph.ts` | Implemented | [uc-42](graphs/uc-42-series-graph.md) |
| UC-43 | Filter the series graph | `src/ui/SeriesGraph.svelte`, `src/domain/universeGraph.ts` | Implemented | [uc-43](graphs/uc-43-filter-series-graph.md) |
| UC-44 | Series graph in full screen | `src/ui/SeriesGraph.svelte` | Implemented | [uc-44](graphs/uc-44-series-graph-full-screen.md) |
| UC-45 | Restore the copy made before an update or import | `src/ui/Settings.svelte`, `src/storage/snapshot.ts` | Implemented | [uc-45](backup/uc-45-restore-safety-copy.md) |
| UC-46 | See and filter books by reading status | `src/ui/Library.svelte`, `src/domain/readingStatus.ts` | Implemented | [uc-46](library/uc-46-filter-library-by-status.md) |
| UC-47 | Receive a backup shared to Personae | `src/sw.ts`, `src/ui/Settings.svelte` | Implemented | [uc-47](backup/uc-47-receive-shared-backup.md) |
| UC-48 | Note what a character is in each book | `src/ui/EntryCard.svelte`, `src/domain/workNotes.ts` | Implemented | [uc-48](characters/uc-48-note-per-book.md) |
| UC-49 | Set a book's release year and story order | `src/ui/WorkCard.svelte`, `src/domain/work.ts` | Implemented | [uc-49](library/uc-49-year-and-story-order.md) |
| UC-50 | Choose the order of a series | `src/ui/Library.svelte`, `src/domain/library.ts` | Implemented | [uc-50](library/uc-50-series-order.md) |
| UC-51 | Fullscreen while reading | `src/ui/Home.svelte`, `src/pwa/fullscreen.ts` | Implemented | [uc-51](look/uc-51-fullscreen-reading.md) |
| UC-52 | Keep notes on the book | `src/ui/Home.svelte`, `src/domain/homeTabs.ts`, `src/domain/notes.ts` | Implemented | [uc-52](library/uc-52-book-notes.md) |
| UC-53 | Read the next book in the same translation | `src/ui/Library.svelte`, `src/domain/editions.ts` | Implemented | [uc-53](library/uc-53-next-book-same-edition.md) |
| UC-54 | Rename a character in the edition being read | `src/ui/EntryCard.svelte`, `src/domain/names.ts` | Implemented | [uc-54](characters/uc-54-rename-in-active-edition.md) |
