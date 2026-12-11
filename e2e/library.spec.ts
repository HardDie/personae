import { addCharacter, addFirstBook, backToList, expect, open, openCharacter, test } from './helpers.ts'

test('series, reading now, editions and appearances', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Eddard Stark')
  await backToList(page)

  // Rename the default book and add editions.
  await page.getByRole('link', { name: /Reading now/ }).click()
  await page.getByRole('link', { name: /My book/ }).click()
  await page.getByRole('textbox', { name: 'Title' }).fill('A Game of Thrones')
  for (const label of ['English', 'Russian']) {
    await page.getByRole('textbox', { name: 'New edition' }).fill(label)
    await page.getByRole('button', { name: 'Add', exact: true }).click()
  }
  await page.getByRole('radio', { name: 'Use Russian' }).check()

  // Second book in the same series.
  await page.getByRole('link', { name: '‹ Library' }).click()
  await page.getByRole('button', { name: 'Add book or TV show' }).click()
  await page.getByPlaceholder('e.g. A Clash of Kings').fill('A Clash of Kings')
  await expect(page.getByPlaceholder('e.g. A Song of Ice and Fire')).toHaveValue('A Game of Thrones')
  await page.getByPlaceholder('e.g. A Song of Ice and Fire').fill('A Song of Ice and Fire')
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'A Song of Ice and Fire' })).toBeVisible()

  // Home reads book 2; filter shows nobody yet.
  await page.getByRole('link', { name: '‹ Characters' }).click()
  await expect(page.locator('.reading')).toContainText('A Clash of Kings')
  await page.getByRole('button', { name: 'Filter' }).click()
  const workFilter = page.getByRole('combobox', { name: 'Work' })
  await workFilter.selectOption({ label: 'A Clash of Kings' })
  await expect(page.locator('.list li')).toHaveCount(0)
  await workFilter.selectOption({ label: 'Any work' })

  // Edition name and appearance.
  await openCharacter(page, /Eddard Stark/)
  await page.getByRole('textbox', { name: 'Name in A Game of Thrones · Russian' }).fill('Эддард Старк')
  await page.getByRole('checkbox', { name: 'A Clash of Kings' }).check()
  await backToList(page)
  await page.getByRole('button', { name: 'Filter' }).click()
  await workFilter.selectOption({ label: 'A Clash of Kings' })
  await expect(page.locator('.list li')).toHaveCount(1)
  await page.getByRole('button', { name: 'Clear filter' }).click()

  // Back to book 1: Russian edition name is shown.
  await page.getByRole('link', { name: /Reading now/ }).click()
  await page.getByRole('link', { name: /A Game of Thrones/ }).click()
  await page.getByRole('button', { name: 'I am reading this now' }).click()
  await expect(page.locator('.list .name')).toHaveText(['Эддард Старк'])
  await expect(page.locator('.list .aka')).toHaveText(['(Eddard Stark)'])
  await page.getByRole('searchbox', { name: 'Find or add a character' }).fill('эддард')
  await expect(page.locator('.list li')).toHaveCount(1)
})

test('first launch asks for a book; deleting the last one asks again', async ({ page }) => {
  await open(page, null)

  // No default book: a welcome screen instead of the character list.
  await expect(page.getByRole('heading', { name: 'Welcome' })).toBeVisible()
  await expect(page.getByRole('searchbox', { name: 'Find or add a character' })).toHaveCount(0)

  // The library opens with the add form; nothing to share characters with yet.
  await page.getByRole('link', { name: 'Add book or TV show' }).click()
  await expect(page.getByPlaceholder('e.g. A Clash of Kings')).toBeVisible()
  await expect(page.getByRole('combobox', { name: 'Shares characters with' })).toHaveCount(0)
  await page.getByRole('link', { name: '‹ Characters' }).click()
  await addFirstBook(page, 'Dune')
  await addCharacter(page, 'Paul Atreides')
  await backToList(page)

  // Delete the only book: the library is empty and asks for a new one.
  await page.getByRole('link', { name: /Reading now/ }).click()
  await page.getByRole('link', { name: /Dune/ }).click()
  await page.getByRole('button', { name: 'Delete book' }).click()
  await expect(page.getByText('Add the book or TV show you are reading.')).toBeVisible()
  await expect(page.getByPlaceholder('e.g. A Clash of Kings')).toBeVisible()
  await expect(page.getByRole('link', { name: /My book/ })).toHaveCount(0)
  await page.getByRole('link', { name: '‹ Characters' }).click()
  await expect(page.getByRole('heading', { name: 'Welcome' })).toBeVisible()
})
