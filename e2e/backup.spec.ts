import { addCharacter, backToList, chips, expect, open, openCharacter, relate, test } from './helpers.ts'

test('backup from one device merges into another', async ({ newDevice }) => {
  // Device B makes a backup.
  const b = await newDevice()
  await open(b)
  await addCharacter(b, 'Bran')
  await backToList(b)
  await addCharacter(b, 'Hodor')
  await relate(b, /^Master/, 'Bran')
  await expect(chips(b)).toHaveText(['Master Bran'])
  await backToList(b)
  await b.getByRole('link', { name: 'Settings' }).click()
  const [download] = await Promise.all([b.waitForEvent('download'), b.getByRole('button', { name: 'Save backup file' }).click()])
  expect(download.suggestedFilename()).toMatch(/^personae-backup-\d{4}-\d{2}-\d{2}\.json$/)
  const file = test.info().outputPath('backup.json')
  await download.saveAs(file)
  await expect(b.getByText('Last backup: today')).toBeVisible()

  // Device A starts empty and restores it from the welcome screen.
  const a = await newDevice()
  await open(a, null)
  await a.getByRole('link', { name: 'Restore a backup' }).click()
  await a.locator('input[type=file]').setInputFiles(file)
  await expect(a.getByText('with 2 characters')).toBeVisible()
  await a.getByRole('button', { name: 'Merge' }).click()
  await expect(a.getByRole('status')).toContainText('Imported: 5 new')
  await a.getByRole('link', { name: '‹ All characters' }).click()
  await expect(a.locator('.reading')).toContainText('My book')
  await addCharacter(a, 'Arya')
  await backToList(a)
  await expect(a.locator('.list .name')).toHaveText(['Arya', 'Bran', 'Hodor'])

  // The relation came along; both ends show it.
  await openCharacter(a, 'Hodor')
  await expect(chips(a)).toHaveText(['Master Bran'])
  await chips(a).first().click()
  await expect(chips(a)).toHaveText(['Servant Hodor'])
})

test('a foreign file is rejected', async ({ page }) => {
  await open(page)
  await page.getByRole('link', { name: 'Settings' }).click()
  await page.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') })
  await expect(page.getByRole('alert')).toHaveText('This is not a Personae backup.')
})
