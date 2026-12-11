import { addCharacter, addFirstBook, backToList, expect, open, openCharacter, test } from './helpers.ts'

test('series, reading now, editions and appearances', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Eddard Stark')
  await backToList(page)

  // Rename the default book and add editions.
  await page.getByRole('link', { name: /Reading now/ }).click()
  await page.getByRole('link', { name: 'Edit My book' }).click()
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
  // By default a new book shares characters with nothing.
  const shares = page.getByRole('combobox', { name: 'Shares characters with' })
  await expect(shares.locator('option:checked')).toHaveText('Nothing — new set of characters')
  await expect(page.getByPlaceholder('e.g. A Song of Ice and Fire')).toHaveCount(0)
  await shares.selectOption({ label: 'A Game of Thrones' })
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
  await page.getByRole('link', { name: 'Edit A Game of Thrones' }).click()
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
  await page.getByRole('link', { name: 'Edit Dune' }).click()
  await page.getByRole('button', { name: 'Delete book' }).click()
  await expect(page.getByText('Add the book or TV show you are reading.')).toBeVisible()
  await expect(page.getByPlaceholder('e.g. A Clash of Kings')).toBeVisible()
  await expect(page.getByRole('button', { name: /Dune/ })).toHaveCount(0)
  await page.getByRole('link', { name: '‹ Characters' }).click()
  await expect(page.getByRole('heading', { name: 'Welcome' })).toBeVisible()
})

test('tapping a book in the library reads it now; the pencil edits it', async ({ page }) => {
  await open(page, 'Book 1')
  await addCharacter(page, 'Arya')
  await backToList(page)
  await page.getByRole('link', { name: /Reading now/ }).click()
  await page.getByRole('button', { name: 'Add book or TV show' }).click()
  await page.getByPlaceholder('e.g. A Clash of Kings').fill('Other story')
  await page.getByRole('combobox', { name: 'Shares characters with' }).selectOption({ label: 'Nothing — new set of characters' })
  await page.getByRole('button', { name: 'Add', exact: true }).click()

  // The line goes to the list of that book.
  await page.getByRole('button', { name: /Book 1/ }).click()
  await expect(page.locator('.reading')).toContainText('Book 1')
  await expect(page.locator('.list .name')).toHaveText(['Arya'])

  await page.getByRole('link', { name: /Reading now/ }).click()
  await page.getByRole('button', { name: /Other story/ }).click()
  await expect(page.locator('.reading')).toContainText('Other story')
  await expect(page.locator('.list li')).toHaveCount(0)

  // The pencil opens the book's screen and changes nothing.
  await page.getByRole('link', { name: /Reading now/ }).click()
  await page.getByRole('link', { name: 'Edit Book 1' }).click()
  await expect(page.getByRole('textbox', { name: 'Title' })).toHaveValue('Book 1')
  await page.getByRole('link', { name: '‹ Library' }).click()
  await expect(page.getByRole('button', { name: /Other story/ })).toContainText('reading now')
})
