import type { Page } from '@playwright/test'
import { addCharacter, backToList, expect, open, test } from './helpers.ts'

/**
 * Builds the `personae` database as an older app left it. Runs on a page of the
 * same origin that does not start the app.
 * v6 (app 0.14): native version 60, works without a reading status.
 * v7 (app 0.18): native version 70, works with a status, two books, entries without notes per book.
 * v8 (app 0.19): native version 80, as v7 plus notes per book; series without a work order.
 * v9 (app 0.21): native version 90, as v8 plus the work order; works without notes.
 */
async function oldDatabase(page: Page, dexieVersion: 6 | 7 | 8 | 9 = 6): Promise<void> {
  await page.goto('./favicon.svg')
  await page.evaluate(
    (version) =>
      new Promise<void>((resolve, reject) => {
        type Store = { createIndex(n: string, k: string): void; put(v: object): void }
        type Req = {
          result: { createObjectStore(n: string, o: object): Store; close(): void }
          transaction: { objectStore(n: string): Store }
          onupgradeneeded: () => void
          onsuccess: () => void
          onerror: () => void
          error: unknown
        }
        const idb = (globalThis as unknown as { indexedDB: { open(n: string, v: number): Req } }).indexedDB
        const stores: Record<string, string[]> = {
          universes: ['updatedAt'],
          works: ['universeId', 'updatedAt'],
          entries: ['universeId', 'updatedAt'],
          settings: [],
          relations: ['universeId', 'fromId', 'toId', 'updatedAt'],
        }
        const v7 = version >= 7
        const req = idb.open('personae', version * 10)
        req.onupgradeneeded = () => {
          for (const [name, indexes] of Object.entries(stores)) {
            const store = req.result.createObjectStore(name, { keyPath: name === 'settings' ? 'key' : 'id' })
            for (const i of indexes) store.createIndex(i, i)
          }
          const t = req.transaction
          t.objectStore('universes').put({ id: 'u', name: 'Dune', cardFields: ['aliases', 'summary'], createdAt: 1, updatedAt: 1, ...(version >= 9 && { workOrder: 'release' }) })
          t.objectStore('works').put({ id: 'w', universeId: 'u', title: 'Dune', type: 'book', editions: [], createdAt: 1, updatedAt: 1, ...(v7 && { status: 'reading' }) })
          if (v7) t.objectStore('works').put({ id: 'w2', universeId: 'u', title: 'Dune Messiah', type: 'book', editions: [], status: 'new', createdAt: 2, updatedAt: 2 })
          t.objectStore('entries').put({
            id: 'e', universeId: 'u', kind: 'character', names: [{ value: 'Paul', kind: 'main' }], workIds: ['w'],
            summary: '', appearance: '', notes: '', gender: 'unknown', race: '', age: '', occupation: '', location: '',
            status: 'unknown', tags: [], log: [], createdAt: 1, updatedAt: 1, ...(version >= 8 && { workNotes: {} }),
          })
        }
        req.onsuccess = () => {
          req.result.close()
          resolve()
        }
        req.onerror = () => reject(req.error)
      }),
    dexieVersion,
  )
}

const names = (page: Page) => page.locator('.list .name')

test('an older database is copied before its upgrade; the copy restores', async ({ page }) => {
  await oldDatabase(page)
  await page.goto('./')
  await page.getByRole('button', { name: 'Later' }).click()

  // The upgrade ran: the old book opens with its character.
  await expect(page.locator('.reading')).toContainText('Dune')
  await expect(names(page)).toHaveText(['Paul'])

  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByRole('heading', { name: 'Copy before update' })).toBeVisible()
  await expect(page.getByText(/before the update to version .+\. It holds 1 character\./)).toBeVisible()
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save as file' }).click()])
  expect(download.suggestedFilename()).toMatch(/^personae-before-update-\d{4}-\d{2}-\d{2}\.json$/)

  // Later changes go away on Restore; the copy stays.
  await page.goto('./#/')
  await addCharacter(page, 'Jessica')
  await backToList(page)
  await expect(names(page)).toHaveText(['Jessica', 'Paul'])
  await page.getByRole('link', { name: 'Settings' }).click()
  await page.getByRole('button', { name: 'Restore' }).click()
  await expect(page.getByRole('status')).toHaveText('Data restored from the copy.')
  await expect(page.getByRole('heading', { name: 'Copy before update' })).toBeVisible()
  await page.goto('./#/')
  await expect(names(page)).toHaveText(['Paul'])

  // A normal launch takes no new copy.
  await page.reload()
  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByText(/It holds 1 character\./)).toBeVisible()
})

test('a v7 database gets notes per book; the copy before the update restores it', async ({ page }) => {
  await oldDatabase(page, 7)
  await page.goto('./')
  await page.getByRole('button', { name: 'Later' }).click()

  // The upgrade ran: the card offers a note per book.
  await expect(page.locator('.reading')).toContainText('Dune')
  await page.locator('.list').getByRole('link', { name: 'Paul' }).click()
  const note = page.getByRole('textbox', { name: 'Note for Dune' })
  await expect(note).toHaveValue('')
  await note.fill('the heir')
  await backToList(page)

  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByRole('heading', { name: 'Copy before update' })).toBeVisible()
  await expect(page.getByText(/before the update to version .+\. It holds 1 character\./)).toBeVisible()
  await page.getByRole('button', { name: 'Restore' }).click()
  await expect(page.getByRole('status')).toHaveText('Data restored from the copy.')

  // The copy holds the data before the note.
  await page.goto('./#/')
  await page.locator('.list').getByRole('link', { name: 'Paul' }).click()
  await expect(page.getByRole('textbox', { name: 'Note for Dune' })).toHaveValue('')
})

test('a v8 database gets the series order; the copy before the update restores it', async ({ page }) => {
  await oldDatabase(page, 8)
  await page.goto('./#/library')
  await page.getByRole('button', { name: 'Later' }).click()

  // The upgrade ran: the series lists its books by year, the default.
  const order = page.getByRole('group', { name: 'Order of Dune' })
  await expect(order.getByRole('button', { name: 'By year' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('section.series .line .title')).toHaveText(['Dune', 'Dune Messiah'])
  await order.getByRole('button', { name: 'By story' }).click()
  await expect(order.getByRole('button', { name: 'By story' })).toHaveAttribute('aria-pressed', 'true')

  await page.goto('./#/settings')
  await expect(page.getByRole('heading', { name: 'Copy before update' })).toBeVisible()
  await expect(page.getByText(/before the update to version .+\. It holds 1 character\./)).toBeVisible()
  await page.getByRole('button', { name: 'Restore' }).click()
  await expect(page.getByRole('status')).toHaveText('Data restored from the copy.')

  // The copy holds the series before the choice; import upgrades it again.
  await page.goto('./#/library')
  await expect(order.getByRole('button', { name: 'By year' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('section.series .line .title')).toHaveText(['Dune', 'Dune Messiah'])
})

test('a v9 database gets notes on books; the copy before the update restores it', async ({ page }) => {
  await oldDatabase(page, 9)
  await page.goto('./')
  await page.getByRole('button', { name: 'Later' }).click()

  // The upgrade ran: the Notes tab is there and empty.
  await expect(page.locator('.reading')).toContainText('Dune')
  await page.getByRole('tab', { name: 'Notes' }).click()
  await expect(page.getByText('No notes yet.')).toBeVisible()
  await page.getByRole('button', { name: 'Add note' }).click()
  await page.getByRole('textbox', { name: 'Quick note' }).fill('Desert planet')
  await page.getByRole('button', { name: 'Save note' }).click()
  await expect(page.getByRole('textbox', { name: 'Note', exact: true })).toHaveValue('Desert planet')

  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByRole('heading', { name: 'Copy before update' })).toBeVisible()
  await expect(page.getByText(/before the update to version .+\. It holds 1 character\./)).toBeVisible()
  await page.getByRole('button', { name: 'Restore' }).click()
  await expect(page.getByRole('status')).toHaveText('Data restored from the copy.')

  // The copy holds the book before the note; import upgrades it again.
  await page.goto('./#/')
  await page.getByRole('tab', { name: 'Notes' }).click()
  await expect(page.getByText('No notes yet.')).toBeVisible()
})

test('"Replace all" keeps a copy first; Restore undoes the import', async ({ page }) => {
  await open(page, 'Dune')
  await addCharacter(page, 'Paul')
  await backToList(page)
  await page.getByRole('link', { name: 'Settings' }).click()
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save backup file' }).click()])
  const file = test.info().outputPath('backup.json')
  await download.saveAs(file)

  await page.goto('./#/')
  await addCharacter(page, 'Jessica')
  await backToList(page)

  // A merge takes no copy.
  await page.getByRole('link', { name: 'Settings' }).click()
  await page.locator('input[type=file]').setInputFiles(file)
  await page.getByRole('button', { name: 'Merge' }).click()
  await expect(page.getByRole('status')).toContainText('Imported')
  await expect(page.getByRole('heading', { name: /^Copy before/ })).toHaveCount(0)

  // "Replace all" with the older file loses Jessica, but keeps a copy.
  await page.locator('input[type=file]').setInputFiles(file)
  await page.getByRole('button', { name: 'Replace all' }).click()
  await expect(page.getByRole('status')).toHaveText('All data replaced with the backup.')
  await expect(page.getByRole('heading', { name: 'Copy before import' })).toBeVisible()
  await expect(page.getByText(/before a backup replaced all data\. It holds 2 characters\./)).toBeVisible()
  await page.goto('./#/')
  await expect(names(page)).toHaveText(['Paul'])

  await page.getByRole('link', { name: 'Settings' }).click()
  const [copy] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save as file' }).click()])
  expect(copy.suggestedFilename()).toMatch(/^personae-before-import-\d{4}-\d{2}-\d{2}\.json$/)
  await page.getByRole('button', { name: 'Restore' }).click()
  await expect(page.getByRole('status')).toHaveText('Data restored from the copy.')
  // Restoring took no new copy: the one restored is still there.
  await expect(page.getByText(/It holds 2 characters\./)).toBeVisible()
  await page.goto('./#/')
  await expect(names(page)).toHaveText(['Jessica', 'Paul'])
})

test('Settings hides the copy after 30 days; the copy stays stored', async ({ page }) => {
  const DAY = 24 * 60 * 60 * 1000
  const start = Date.now() - 40 * DAY
  await page.clock.install({ time: start })
  await open(page, 'Dune')
  await addCharacter(page, 'Paul')
  await backToList(page)
  await page.getByRole('link', { name: 'Settings' }).click()
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save backup file' }).click()])
  const file = test.info().outputPath('backup.json')
  await download.saveAs(file)
  await page.locator('input[type=file]').setInputFiles(file)
  await page.getByRole('button', { name: 'Replace all' }).click()
  await expect(page.getByRole('heading', { name: 'Copy before import' })).toBeVisible()

  // Day 29: still offered.
  await page.clock.setSystemTime(start + 29 * DAY)
  await page.goto('./#/')
  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByRole('heading', { name: 'Copy before import' })).toBeVisible()

  // Day 31: the section is gone, the copy is not.
  await page.clock.setSystemTime(start + 31 * DAY)
  await page.goto('./#/')
  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByRole('heading', { name: 'Backup' })).toBeVisible()
  await expect(page.getByRole('heading', { name: /^Copy before/ })).toHaveCount(0)
  const stored = await page.evaluate(
    () =>
      new Promise<number>((resolve, reject) => {
        type Req<T> = { result: T; onsuccess: () => void; onerror: () => void; error: unknown }
        type Db = { transaction(n: string): { objectStore(n: string): { count(): Req<number> } }; close(): void }
        const idb = (globalThis as unknown as { indexedDB: { open(n: string): Req<Db> } }).indexedDB
        const req = idb.open('personae-snapshots')
        req.onsuccess = () => {
          const count = req.result.transaction('snapshots').objectStore('snapshots').count()
          count.onsuccess = () => {
            req.result.close()
            resolve(count.result)
          }
        }
        req.onerror = () => reject(req.error)
      }),
  )
  expect(stored).toBe(1)
})
