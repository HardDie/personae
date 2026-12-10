import { addCharacter, backToList, expect, open, test } from './helpers.ts'

test('backup from one device merges into another', async ({ browser }) => {
  // Device B makes a backup.
  const b = await (await browser.newContext({ acceptDownloads: true })).newPage()
  await open(b)
  await addCharacter(b, 'Bran')
  await backToList(b)
  await addCharacter(b, 'Hodor')
  await backToList(b)
  await b.getByRole('link', { name: 'Settings' }).click()
  const [download] = await Promise.all([b.waitForEvent('download'), b.getByRole('button', { name: 'Save backup file' }).click()])
  expect(download.suggestedFilename()).toMatch(/^personae-backup-\d{4}-\d{2}-\d{2}\.json$/)
  const file = test.info().outputPath('backup.json')
  await download.saveAs(file)
  await expect(b.getByText('Last backup: today')).toBeVisible()

  // Device A merges it.
  const a = await (await browser.newContext()).newPage()
  await open(a)
  await addCharacter(a, 'Arya')
  await backToList(a)
  await a.getByRole('link', { name: 'Settings' }).click()
  await a.locator('input[type=file]').setInputFiles(file)
  await expect(a.getByText('with 2 characters')).toBeVisible()
  await a.getByRole('button', { name: 'Merge' }).click()
  await expect(a.getByRole('status')).toContainText('Imported: 2 new')
  await a.getByRole('link', { name: '‹ All characters' }).click()
  await expect(a.locator('.list .name')).toHaveText(['Arya', 'Bran', 'Hodor'])
})

test('a foreign file is rejected', async ({ page }) => {
  await open(page)
  await page.getByRole('link', { name: 'Settings' }).click()
  await page.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') })
  await expect(page.getByRole('alert')).toHaveText('This is not a Personae backup.')
})
