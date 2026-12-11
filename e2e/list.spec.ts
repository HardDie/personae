import { addCharacter, backToList, expect, open, openCharacter, setFields, test } from './helpers.ts'

const names = '.list .name'

test('sort is remembered, filters reset on relaunch', async ({ page }) => {
  await open(page)
  await setFields(page, ['Status', 'Tags'])
  for (const name of ['Bran', 'Arya', 'Ned']) {
    await addCharacter(page, name)
    if (name === 'Ned') await page.getByRole('combobox', { name: 'Status' }).selectOption('dead')
    if (name !== 'Bran') {
      await page.getByLabel('Tags').fill('Stark')
      await page.getByLabel('Tags').press('Enter')
    }
    await backToList(page)
  }
  await expect(page.locator(names)).toHaveText(['Arya', 'Bran', 'Ned'])

  await page.getByRole('combobox', { name: 'Sort' }).selectOption('added')
  await expect(page.locator(names)).toHaveText(['Ned', 'Arya', 'Bran'])

  await page.getByRole('button', { name: 'Filter' }).click()
  await page.getByRole('combobox', { name: 'Tag' }).selectOption('Stark')
  await expect(page.locator(names)).toHaveText(['Ned', 'Arya'])
  await page.getByRole('combobox', { name: 'Status' }).selectOption('dead')
  await expect(page.locator(names)).toHaveText(['Ned'])
  await expect(page.getByRole('button', { name: 'Filter · 2' })).toBeVisible()

  // The filter survives a visit to a card.
  await openCharacter(page, 'Ned')
  await backToList(page)
  await expect(page.locator(names)).toHaveText(['Ned'])

  await page.reload()
  await expect(page.getByRole('combobox', { name: 'Sort' })).toHaveValue('added')
  await expect(page.locator(names)).toHaveText(['Ned', 'Arya', 'Bran'])
  await expect(page.getByRole('button', { name: 'Filter', exact: true })).toBeVisible()
})

test('recently viewed strip and sort', async ({ page }) => {
  await open(page)
  for (const name of ['Arya', 'Bran', 'Cersei']) {
    await addCharacter(page, name)
    await backToList(page)
  }
  await openCharacter(page, 'Arya')
  await backToList(page)
  await openCharacter(page, 'Bran')
  await backToList(page)

  const recent = page.getByRole('region', { name: 'Recently viewed' }).getByRole('link')
  await expect(recent).toHaveText(['Bran', 'Arya', 'Cersei'])
  await page.getByRole('combobox', { name: 'Sort' }).selectOption('viewed')
  await expect(page.locator(names)).toHaveText(['Bran', 'Arya', 'Cersei'])

  await recent.filter({ hasText: 'Cersei' }).click()
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Cersei')
  await backToList(page)
  await expect(recent).toHaveText(['Cersei', 'Bran', 'Arya'])

  // Hidden while searching.
  await page.getByRole('searchbox', { name: 'Find or add a character' }).fill('a')
  await expect(recent).toHaveCount(0)
})

test('bulk add skips names that exist', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Eddard Stark')
  await backToList(page)

  await page.getByRole('link', { name: 'Add many' }).click()
  await page.getByRole('textbox', { name: 'Names, one per line' }).fill('- Arya Stark\nBran Stark\n\neddard stark\nArya Stark\n')
  await expect(page.locator('.new li')).toHaveText(['Arya Stark', 'Bran Stark'])
  await expect(page.locator('.existing li')).toHaveText(['eddard stark'])
  await page.getByRole('button', { name: 'Add 2 characters' }).click()

  await expect(page.getByText('Added 2 characters')).toBeVisible()
  await expect(page.locator(names)).toHaveText(['Arya Stark', 'Bran Stark', 'Eddard Stark'])
})

test('search tolerates typos and the other alphabet', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Tyrion Lannister')
  await backToList(page)
  await addCharacter(page, 'Джон Сноу')
  await backToList(page)

  const search = page.getByRole('searchbox', { name: 'Find or add a character' })
  await search.fill('Тирион')
  await expect(page.locator(names)).toHaveText(['Tyrion Lannister'])
  await search.fill('Lanister')
  await expect(page.locator(names)).toHaveText(['Tyrion Lannister'])
  await search.fill('jon')
  await expect(page.locator(names)).toHaveText(['Джон Сноу'])
  // Not an exact name, so adding is still offered.
  await expect(page.getByRole('button', { name: 'Add “jon”' })).toBeVisible()
})

test('find field and Add note sit in a bottom bar', async ({ page }) => {
  await open(page)
  const viewport = page.viewportSize()!
  const bar = await page.getByRole('searchbox', { name: 'Find or add a character' }).boundingBox()
  expect(bar!.y + bar!.height).toBeGreaterThan(viewport.height - 80)

  await addCharacter(page, 'Arya')
  const button = await page.getByRole('button', { name: 'Add note' }).boundingBox()
  expect(button!.y + button!.height).toBeGreaterThan(viewport.height - 80)
})
