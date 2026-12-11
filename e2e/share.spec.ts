import type { Page } from '@playwright/test'
import { addCharacter, backToList, expect, open, test } from './helpers.ts'

// The share target and offline mode need the real service worker.
test.use({ serviceWorkers: 'allow' })

/** Waits until the service worker is active; later navigations go through it. */
async function workerReady(page: Page): Promise<void> {
  await page.evaluate('navigator.serviceWorker.ready.then(() => true)')
}

/** A backup file of schema 6 with one series, one book and the given characters. */
function backup(...names: string[]): Buffer {
  const file = {
    app: 'personae',
    schemaVersion: 6,
    exportedAt: Date.UTC(2026, 11, 1, 12),
    universes: [{ id: 'u', name: 'Dune', cardFields: ['aliases', 'summary'], createdAt: 1, updatedAt: 1 }],
    works: [{ id: 'w', universeId: 'u', title: 'Dune', type: 'book', editions: [], status: 'reading', createdAt: 1, updatedAt: 1 }],
    entries: names.map((name, i) => ({
      id: `e${i}`, universeId: 'u', kind: 'character', names: [{ value: name, kind: 'main' }], workIds: ['w'],
      summary: '', appearance: '', notes: '', gender: 'unknown', race: '', age: '', occupation: '', location: '',
      status: 'unknown', tags: [], log: [], createdAt: 1, updatedAt: 1,
    })),
    relations: [],
  }
  return Buffer.from(JSON.stringify(file))
}

/**
 * Sends a file the way Android's share sheet does: a multipart POST to the
 * manifest's action URL, as a page navigation.
 */
async function share(page: Page, name: string, mimeType: string, buffer: Buffer): Promise<void> {
  await page.evaluate(`document.body.insertAdjacentHTML('beforeend',
    '<form id="share" method="post" enctype="multipart/form-data" action="share-target"><input type="file" name="backup"></form>')`)
  await page.locator('#share input').setInputFiles({ name, mimeType, buffer })
  await page.evaluate(`document.getElementById('share').submit()`)
  await page.waitForURL(/#\/settings$/)
}

const names = (page: Page) => page.locator('.list .name')

test('a shared backup opens the import box; Merge imports it', async ({ page }) => {
  await open(page, null)
  await workerReady(page)

  await share(page, 'personae-backup-2026-12-01.txt', 'text/plain', backup('Jessica'))
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
  const box = page.locator('.pending')
  await expect(box).toContainText('Backup from')
  await expect(box).toContainText('1 character')
  // Nothing is imported before a tap: the library is still empty.
  await page.goto('./#/')
  await expect(page.getByRole('link', { name: 'Add book or TV show' })).toBeVisible()

  // The file is taken once: a second visit finds nothing waiting.
  await page.goto('./#/settings/shared')
  await expect(page.getByRole('alert')).toHaveText('No file came with the share. Choose it here instead.')

  await share(page, 'personae-backup-2026-12-01.json', 'application/json', backup('Jessica'))
  await page.getByRole('button', { name: 'Merge' }).click()
  await expect(page.getByRole('status')).toContainText('Imported: 3 new')
  await page.goto('./#/')
  await expect(names(page)).toHaveText(['Jessica'])
})

test('"Replace all" on a shared backup keeps a copy first', async ({ page }) => {
  await open(page, 'Dune')
  await addCharacter(page, 'Paul')
  await backToList(page)
  await workerReady(page)

  await share(page, 'personae-backup-2026-12-01.txt', 'text/plain', backup('Jessica', 'Leto'))
  await page.getByRole('button', { name: 'Replace all' }).click()
  await expect(page.getByRole('status')).toHaveText('All data replaced with the backup.')
  await expect(page.getByRole('heading', { name: 'Copy before import' })).toBeVisible()
  await page.goto('./#/')
  await expect(names(page)).toHaveText(['Jessica', 'Leto'])
})

test('a shared file that is not a backup is refused; Cancel clears the box', async ({ page }) => {
  await open(page, null)
  await workerReady(page)
  await share(page, 'notes.txt', 'text/plain', Buffer.from('Shopping list'))
  await expect(page.getByRole('alert')).toHaveText('This is not a Personae backup: the file is not JSON.')
  await expect(page.locator('.pending')).toHaveCount(0)

  await share(page, 'personae-backup.txt', 'text/plain', backup('Jessica'))
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.locator('.pending')).toHaveCount(0)
})

test('offline: the app and the lazy graph chunk come from the precache', async ({ page, context }) => {
  await open(page, 'Dune')
  await workerReady(page)
  const cached = (await page.evaluate(
    `caches.keys().then((names) => Promise.all(names.map((n) => caches.open(n).then((c) => c.keys())))).then((lists) => lists.flat().map((r) => r.url))`,
  )) as string[]
  expect(cached.some((url) => /\/assets\/cytoscape[^/]*\.js/.test(url))).toBe(true)
  expect(cached.some((url) => url.includes('/splash/'))).toBe(false)

  await context.setOffline(true)
  await page.reload()
  await expect(page.locator('.reading')).toContainText('Dune')
  await addCharacter(page, 'Paul')
  await context.setOffline(false)
})

test.describe('iPhone', () => {
  test.use({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' })

  test('import says to save the file to Files first', async ({ page }) => {
    await page.goto('./#/settings')
    await expect(page.getByText('On iPhone or iPad, save the file to Files first, then choose it here.')).toBeVisible()
  })
})

test('other phones get no Files hint', async ({ page }) => {
  await page.goto('./#/settings')
  await expect(page.getByRole('heading', { name: 'Import' })).toBeVisible()
  await expect(page.getByText(/save the file to Files first/)).toHaveCount(0)
})
