import type { Page } from '@playwright/test'
import { addCharacter, backToList, expect, open, openCharacter, test } from './helpers.ts'

async function toLibrary(page: Page): Promise<void> {
  await page.getByRole('link', { name: /Reading now/ }).click()
}

async function editBook(page: Page, title: string): Promise<void> {
  await toLibrary(page)
  await page.getByRole('link', { name: `Edit ${title}` }).click()
}

async function addEdition(page: Page, label: string): Promise<void> {
  await page.getByRole('textbox', { name: 'New edition' }).fill(label)
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(page.getByRole('checkbox', { name: `${label} in this book` })).toBeChecked()
}

/** From a book card back to the characters. */
async function home(page: Page): Promise<void> {
  await page.getByRole('link', { name: '‹ Library' }).click()
  await page.getByRole('link', { name: '‹ Characters' }).click()
}

/** On a character card: unfolds the names in the other editions. */
async function otherEditions(page: Page): Promise<void> {
  await page.getByText('Other editions').click()
}

/** From a book card: read it now and land on its characters. */
async function readNow(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'I am reading this now' }).click()
}

test('a second book picks the series edition; names follow the active edition', async ({ page }) => {
  await open(page, 'Book One')
  await addCharacter(page, 'Eddard Stark')
  await backToList(page)

  // Book 1 is read in translation A.
  await editBook(page, 'Book One')
  await addEdition(page, 'Russian A')
  await home(page)
  await openCharacter(page, /Eddard Stark/)
  await page.getByRole('textbox', { name: 'Name · Russian A' }).fill('Эддард')
  await backToList(page)
  await expect(page.locator('.list .name')).toHaveText(['Эддард'])

  // Book 2 joins the series and starts with translation A.
  await toLibrary(page)
  await page.getByRole('button', { name: 'Add book or TV show' }).click()
  await page.getByPlaceholder('e.g. A Clash of Kings').fill('Book Two')
  await page.getByRole('combobox', { name: 'Shares characters with' }).selectOption({ label: 'Book One' })
  await page.getByPlaceholder('e.g. A Song of Ice and Fire').fill('Saga')
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(page.locator('li', { hasText: 'Book Two' }).locator('.meta')).toContainText('Russian A')
  await page.getByRole('link', { name: '‹ Characters' }).click()
  await expect(page.locator('.reading')).toContainText('Book Two · Russian A')
  await expect(page.locator('.list .name')).toHaveText(['Эддард'])

  // Book 2 switches to translation B; the name falls back until it is entered.
  await editBook(page, 'Book Two')
  await expect(page.getByRole('checkbox', { name: 'Russian A in this book' })).toBeChecked()
  await addEdition(page, 'Russian B')
  await page.getByRole('radio', { name: 'Use Russian B' }).check()
  await home(page)
  await expect(page.locator('.list .name')).toHaveText(['Eddard Stark'])
  await openCharacter(page, /Eddard Stark/)
  await otherEditions(page)
  await expect(page.getByRole('textbox', { name: 'Name in Russian A' })).toHaveValue('Эддард')
  await page.getByRole('textbox', { name: 'Name · Russian B' }).fill('Эдард')
  await backToList(page)
  await expect(page.locator('.list .name')).toHaveText(['Эдард'])

  // Book 1 still reads translation A.
  await editBook(page, 'Book One')
  await expect(page.getByRole('checkbox', { name: 'Russian B in this book' })).not.toBeChecked()
  await readNow(page)
  await expect(page.locator('.list .name')).toHaveText(['Эддард'])
  // Search finds every edition name.
  await page.getByRole('searchbox', { name: 'Find or add a character' }).fill('Эдард')
  await expect(page.locator('.list li')).toHaveCount(1)

  // Unticking B in book 2: no book uses it, so the card no longer offers it.
  await editBook(page, 'Book Two')
  await page.getByRole('checkbox', { name: 'Russian B in this book' }).uncheck()
  await expect(page.getByRole('radio', { name: 'Use Russian A' })).toBeChecked()
  await page.getByRole('link', { name: '‹ Library' }).click()
  await expect(page.locator('li', { hasText: 'Book Two' }).locator('.meta')).toContainText('Russian A')
  await page.getByRole('link', { name: '‹ Characters' }).click()
  await openCharacter(page, /Эддард/)
  await expect(page.getByRole('textbox', { name: 'Name · Russian A' })).toHaveValue('Эддард')
  await expect(page.getByText('Other editions')).toHaveCount(0)
  await expect(page.getByRole('textbox', { name: 'Name in Russian B' })).toHaveCount(0)
})

test('one book in two editions: switching the edition switches the names', async ({ page }) => {
  await open(page, 'Dune')
  await addCharacter(page, 'Paul Atreides')
  await backToList(page)

  await editBook(page, 'Dune')
  await addEdition(page, 'English')
  await addEdition(page, 'German')
  await expect(page.getByRole('radio', { name: 'Use English' })).toBeChecked()
  await home(page)

  await openCharacter(page, /Paul Atreides/)
  await page.getByRole('textbox', { name: 'Name · English' }).fill('Paul')
  await otherEditions(page)
  await page.getByRole('textbox', { name: 'Name in German' }).fill('Paul der Herzog')
  await backToList(page)
  await expect(page.locator('.list .name')).toHaveText(['Paul'])

  await editBook(page, 'Dune')
  await page.getByRole('radio', { name: 'Use German' }).check()
  await home(page)
  await expect(page.locator('.reading')).toContainText('Dune · German')
  await expect(page.locator('.list .name')).toHaveText(['Paul der Herzog'])

  // Both names are kept.
  await page.reload()
  await expect(page.locator('.list .name')).toHaveText(['Paul der Herzog'])
  await openCharacter(page, /Paul der Herzog/)
  await expect(page.getByRole('textbox', { name: 'Name · German' })).toHaveValue('Paul der Herzog')
  await otherEditions(page)
  await expect(page.getByRole('textbox', { name: 'Name in English' })).toHaveValue('Paul')
})

/** Book 1 in edition First, book 2 in edition Second (the author's report). */
async function twoBooksTwoEditions(page: Page): Promise<void> {
  await open(page, 'Book One')
  await editBook(page, 'Book One')
  await addEdition(page, 'First')
  await home(page)
  // Created while First is active: the name is First's name too.
  await addCharacter(page, 'Eddard Stark')
  await expect(page.getByRole('textbox', { name: 'Name · First' })).toHaveValue('Eddard Stark')
  await backToList(page)

  await toLibrary(page)
  await page.getByRole('button', { name: 'Add book or TV show' }).click()
  await page.getByPlaceholder('e.g. A Clash of Kings').fill('Book Two')
  await page.getByRole('combobox', { name: 'Shares characters with' }).selectOption({ label: 'Book One' })
  await page.getByPlaceholder('e.g. A Song of Ice and Fire').fill('Saga')
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await page.getByRole('link', { name: '‹ Characters' }).click()
  await editBook(page, 'Book Two')
  await addEdition(page, 'Second')
  await page.getByRole('radio', { name: 'Use Second' }).check()
  await page.getByRole('checkbox', { name: 'First in this book' }).uncheck()
  await home(page)
  await expect(page.locator('.reading')).toContainText('Book Two · Second')
}

test('renaming in book 2 keeps the name of book 1', async ({ page }) => {
  await twoBooksTwoEditions(page)
  await openCharacter(page, /Eddard Stark/)
  await page.getByRole('textbox', { name: 'Name · Second' }).fill('Ned Stark')
  await backToList(page)
  await expect(page.locator('.list .name')).toHaveText(['Ned Stark'])

  await editBook(page, 'Book One')
  await readNow(page)
  await expect(page.locator('.list .name')).toHaveText(['Eddard Stark'])
  await openCharacter(page, /Eddard Stark/)
  await expect(page.getByRole('textbox', { name: 'Name · First' })).toHaveValue('Eddard Stark')
  await otherEditions(page)
  await expect(page.getByRole('textbox', { name: 'Name in Second' })).toHaveValue('Ned Stark')
})

test('a typo fixed in book 1 reaches book 2 while book 2 has no own name', async ({ page }) => {
  await twoBooksTwoEditions(page)
  await expect(page.locator('.list .name')).toHaveText(['Eddard Stark'])

  await editBook(page, 'Book One')
  await readNow(page)
  await openCharacter(page, /Eddard Stark/)
  await page.getByRole('textbox', { name: 'Name · First' }).fill('Eddard Stark of Winterfell')
  await backToList(page)

  await editBook(page, 'Book Two')
  await readNow(page)
  await expect(page.locator('.list .name')).toHaveText(['Eddard Stark of Winterfell'])
  await openCharacter(page, /Eddard Stark of Winterfell/)
  // Second has no own name: the field shows the fallback.
  await expect(page.getByRole('textbox', { name: 'Name · Second' })).toHaveValue('Eddard Stark of Winterfell')
  await otherEditions(page)
  await expect(page.getByRole('textbox', { name: 'Name in First' })).toHaveValue('Eddard Stark of Winterfell')
})
