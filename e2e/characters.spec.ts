import { addCharacter, backToList, expect, open, test } from './helpers.ts'

test('find or add, edit with autosave, search, survive reload', async ({ page }) => {
  await open(page)
  await expect(page.getByText('Dramatis personae is empty.')).toBeVisible()

  await addCharacter(page, 'Eddard Stark')
  await page.getByPlaceholder('Nicknames').fill('Ned, Lord of Winterfell')
  await page.getByPlaceholder('One line').fill('Head of House Stark')
  await backToList(page)

  await addCharacter(page, 'Arya')
  await backToList(page)
  await expect(page.locator('.list .name')).toHaveText(['Arya', 'Eddard Stark'])

  const search = page.getByRole('searchbox', { name: 'Find or add a character' })
  await search.fill('ned')
  await expect(page.locator('.list .name')).toHaveText(['Eddard Stark'])
  await expect(page.getByRole('button', { name: 'Add “ned”' })).toHaveCount(0)

  await page.reload()
  await expect(page.locator('.list .name')).toHaveText(['Arya', 'Eddard Stark'])
  await expect(page.locator('.list .summary')).toHaveText(['— Head of House Stark'])
})

test('delete with undo', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Ghost')
  await page.getByRole('button', { name: 'Delete character' }).click()
  await expect(page.locator('.list li')).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Ghost')
})
