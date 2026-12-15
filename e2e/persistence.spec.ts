import { chromium, type BrowserContext, type Page } from '@playwright/test'
import { addCharacter, backToList, expect, open, test } from './helpers.ts'

test('data survives closing and reopening the browser', async ({ baseURL }) => {
  // A real profile folder on disk, like the reader's phone: closed, then opened again.
  const profile = test.info().outputPath('profile')
  const errors: string[] = []
  const launch = async (): Promise<[BrowserContext, Page]> => {
    const context = await chromium.launchPersistentContext(profile, {
      channel: 'chrome',
      baseURL,
      viewport: { width: 390, height: 800 },
      serviceWorkers: 'block',
    })
    const page = context.pages()[0] ?? (await context.newPage())
    page.on('pageerror', (e) => errors.push(e.message))
    return [context, page]
  }

  let [context, page] = await launch()
  try {
    await open(page)
    await addCharacter(page, 'Eddard Stark')
    await page.getByPlaceholder('One line').fill('Head of House Stark')
    await backToList(page)
    await expect(page.locator('.list .summary')).toHaveText(['— Head of House Stark'])
  } finally {
    await context.close()
  }

  ;[context, page] = await launch()
  try {
    await page.goto('./')
    await expect(page.locator('.reading')).toContainText('My book')
    await expect(page.locator('.list .name')).toHaveText(['Eddard Stark'])
    await expect(page.locator('.list .summary')).toHaveText(['— Head of House Stark'])
  } finally {
    await context.close()
  }
  expect(errors).toEqual([])
})

/** The parts of the page's window the stub below touches (e2e has no DOM types). */
type Probe = {
  persistCalls: number
  navigator: { storage: { persisted: () => Promise<boolean>; persist: () => Promise<boolean> } }
}

test('the app asks the browser to protect its data on launch', async ({ page }) => {
  // Real Chrome grants protection by its own rules (install, engagement), so
  // a stub stands in for the browser and records whether the app asked.
  await page.addInitScript(() => {
    const w = globalThis as unknown as Probe
    let granted = false
    w.persistCalls = 0
    w.navigator.storage.persisted = async () => granted
    w.navigator.storage.persist = async () => {
      w.persistCalls++
      granted = true
      return true
    }
  })
  await page.goto('./')
  await page.getByRole('button', { name: 'Later' }).click()
  await expect.poll(() => page.evaluate(() => (globalThis as unknown as Probe).persistCalls)).toBe(1)
  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByText('Protected: the browser will not erase your data')).toBeVisible()
})

test('without protection Settings tells the reader to back up', async ({ page }) => {
  await open(page, null)
  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByText('Not protected: the browser may erase data')).toBeVisible()
})

test('after the browser wipes site data, a backup brings everything back', async ({ page, baseURL }) => {
  await open(page)
  await addCharacter(page, 'Bran')
  await backToList(page)
  await addCharacter(page, 'Hodor')
  await backToList(page)
  await page.getByRole('link', { name: 'Settings' }).click()
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save backup file' }).click()])
  const file = test.info().outputPath('backup.json')
  await download.saveAs(file)
  // The backup date is written after the download starts; wiping earlier aborts that write.
  await expect(page.getByText('Backup made.')).toBeVisible()

  // Same as "Clear site data": IndexedDB, caches and storage are gone.
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Storage.clearDataForOrigin', { origin: new URL(baseURL!).origin, storageTypes: 'all' })
  await page.goto('./')
  await expect(page.getByRole('link', { name: 'Restore a backup' })).toBeVisible()

  await page.getByRole('link', { name: 'Restore a backup' }).click()
  await page.locator('input[type=file]').setInputFiles(file)
  await expect(page.getByText('with 2 characters')).toBeVisible()
  await page.getByRole('button', { name: 'Merge' }).click()
  await expect(page.getByRole('status')).toContainText('Imported:')
  await page.getByRole('link', { name: '‹ All characters' }).click()
  await expect(page.locator('.reading')).toContainText('My book')
  await expect(page.locator('.list .name')).toHaveText(['Bran', 'Hodor'])
})
