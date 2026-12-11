import type { Page } from '@playwright/test'
import { addCharacter, backToList, expect, open, openCharacter, test } from './helpers.ts'

/** From Home: a book in the series of `first`; it becomes the book read now. */
async function addToSeries(page: Page, title: string, first: string, series = 'Saga'): Promise<void> {
  await page.getByRole('link', { name: /Reading now/ }).click()
  await page.getByRole('button', { name: 'Add book or TV show' }).click()
  await page.getByPlaceholder('e.g. A Clash of Kings').fill(title)
  await page.getByRole('combobox', { name: 'Shares characters with' }).selectOption({ label: first })
  const name = page.getByPlaceholder('e.g. A Song of Ice and Fire')
  if (await name.isVisible()) await name.fill(series)
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await page.getByRole('link', { name: '‹ Characters' }).click()
  await expect(page.locator('.reading')).toContainText(title)
}

/** From Home: opens the book's screen through the Library. */
async function openBook(page: Page, title: string): Promise<void> {
  await page.getByRole('link', { name: /Reading now/ }).click()
  await page.getByRole('link', { name: `Edit ${title}` }).click()
  await expect(page.getByRole('textbox', { name: 'Title' })).toHaveValue(title)
}

/** On a book's screen: fills year and story number, then goes back Home. */
async function setNumbers(page: Page, title: string, year: string, story?: string): Promise<void> {
  await openBook(page, title)
  await page.getByRole('textbox', { name: 'Release year' }).fill(year)
  if (story !== undefined) await page.getByRole('textbox', { name: 'Story order' }).fill(story)
  await page.getByRole('link', { name: '‹ Library' }).click()
  await page.getByRole('link', { name: '‹ Characters' }).click()
}

const libraryTitles = (page: Page) => page.locator('section.series .line .title')
const appearsIn = (page: Page) => page.locator('.appears .check > span')

test('one book: a year, no story order; the year shows in the Library row', async ({ page }) => {
  await open(page, 'Dune')
  await openBook(page, 'Dune')
  await expect(page.getByRole('textbox', { name: 'Story order' })).toHaveCount(0)

  // Text that is not a year shows an error once the field is left, and is not saved.
  const year = page.getByRole('textbox', { name: 'Release year' })
  await year.fill('19x')
  await year.blur()
  await expect(page.getByText('Enter a whole year from 1 to 2100, or leave it empty.')).toBeVisible()
  await expect(year).toHaveAttribute('aria-invalid', 'true')
  await year.fill('1965')
  await expect(page.getByText(/Enter a whole year/)).toHaveCount(0)

  await page.getByRole('link', { name: '‹ Library' }).click()
  await expect(page.locator('.line .meta')).toHaveText('Book · 1965 · Reading')
  // No series: no order switch.
  await expect(page.getByRole('group', { name: /^Order of/ })).toHaveCount(0)

  // Kept after a reload; clearing the field removes the year.
  await page.reload()
  await page.getByRole('link', { name: 'Edit Dune' }).click()
  await expect(year).toHaveValue('1965')
  await year.fill('')
  await page.getByRole('link', { name: '‹ Library' }).click()
  await expect(page.locator('.line .meta')).toHaveText('Book · Reading')
})

test('the series order switch changes the Library and "Appears in"', async ({ page }) => {
  await open(page, 'Book One')
  await addCharacter(page, 'Arya')
  await backToList(page)
  await addToSeries(page, 'Prequel', 'Book One')
  await addToSeries(page, 'Book Two', 'Saga')

  // Added order while no book has a year or number.
  await page.getByRole('link', { name: /Reading now/ }).click()
  await expect(libraryTitles(page)).toHaveText(['Book One', 'Prequel', 'Book Two'])
  await page.getByRole('link', { name: '‹ Characters' }).click()

  await setNumbers(page, 'Book One', '1996', '1')
  await setNumbers(page, 'Prequel', '2010', '0')
  await setNumbers(page, 'Book Two', '1998', '2')

  // Release order (the default): by year.
  await page.getByRole('link', { name: /Reading now/ }).click()
  const order = page.getByRole('group', { name: 'Order of Saga' })
  await expect(order.getByRole('button', { name: 'By year' })).toHaveAttribute('aria-pressed', 'true')
  await expect(libraryTitles(page)).toHaveText(['Book One', 'Book Two', 'Prequel'])
  await expect(page.locator('.line .meta').first()).toHaveText('Book · 1996 · Reading')
  await page.getByRole('link', { name: '‹ Characters' }).click()
  await openCharacter(page, 'Arya')
  await expect(appearsIn(page)).toHaveText(['Book One', 'Book Two · reading now', 'Prequel'])
  await backToList(page)

  // Story order: by number.
  await page.getByRole('link', { name: /Reading now/ }).click()
  await order.getByRole('button', { name: 'By story' }).click()
  await expect(order.getByRole('button', { name: 'By story' })).toHaveAttribute('aria-pressed', 'true')
  await expect(libraryTitles(page)).toHaveText(['Prequel', 'Book One', 'Book Two'])
  await page.getByRole('link', { name: '‹ Characters' }).click()
  await openCharacter(page, 'Arya')
  await expect(appearsIn(page)).toHaveText(['Prequel', 'Book One', 'Book Two · reading now'])

  // The Home filter by book follows the order too.
  await backToList(page)
  await page.getByRole('button', { name: /^Filter/ }).click()
  await expect(page.getByRole('combobox', { name: 'Work' }).locator('option')).toHaveText(['Any work', 'Prequel', 'Book One', 'Book Two'])

  // The choice is kept. A deep link: no launch picker.
  await page.goto('./#/library')
  await page.reload()
  await expect(libraryTitles(page)).toHaveText(['Prequel', 'Book One', 'Book Two'])
})

test('a story number accepts a comma for halves; a wrong one is not saved', async ({ page }) => {
  await open(page, 'Book One')
  await addToSeries(page, 'Book Two', 'Book One')
  await openBook(page, 'Book Two')
  const story = page.getByRole('textbox', { name: 'Story order' })
  await expect(page.getByText('Place in the story. A prequel gets a smaller number, e.g. 0.')).toBeVisible()
  await story.fill('1,5')
  await story.fill('abc')
  await story.blur()
  await expect(page.getByText('Enter a number such as 1, 2 or 1.5, or leave it empty.')).toBeVisible()
  await page.reload()
  await expect(story).toHaveValue('1.5')
})
