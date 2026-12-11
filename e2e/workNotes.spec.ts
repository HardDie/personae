import type { Page } from '@playwright/test'
import { addCharacter, backToList, expect, open, openCharacter, test } from './helpers.ts'

/** From Home: a second book in the series of "My book"; it becomes the book read now. */
async function addSecondBook(page: Page, title: string): Promise<void> {
  await page.getByRole('link', { name: /Reading now/ }).click()
  await page.getByRole('button', { name: 'Add book or TV show' }).click()
  await page.getByPlaceholder('e.g. A Clash of Kings').fill(title)
  await page.getByRole('combobox', { name: 'Shares characters with' }).selectOption({ label: 'My book' })
  await page.getByPlaceholder('e.g. A Song of Ice and Fire').fill('Saga')
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await page.getByRole('link', { name: '‹ Characters' }).click()
  await expect(page.locator('.reading')).toContainText(title)
}

const note = (page: Page, title: string) => page.getByRole('textbox', { name: `Note for ${title}` })
const notes = (page: Page) => page.getByRole('textbox', { name: /^Note for / })

test('one book: no notes per book; a second book brings them', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Arya')
  await expect(page.getByText('Appears in')).toHaveCount(0)
  await expect(notes(page)).toHaveCount(0)
  await backToList(page)

  await addSecondBook(page, 'Book 2')
  await openCharacter(page, 'Arya')
  await expect(page.getByText('Appears in')).toBeVisible()
  // Only checked books get a note; the book read now is marked.
  await expect(notes(page)).toHaveCount(1)
  await expect(note(page, 'My book')).toBeVisible()
  await expect(page.locator('.appears .check').nth(1)).toHaveText('Book 2 · reading now')
})

test('a note per book is saved, hidden when unchecked and kept', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Arya')
  await backToList(page)
  await addSecondBook(page, 'Book 2')

  await openCharacter(page, 'Arya')
  await note(page, 'My book').fill('scared girl')
  await page.getByRole('checkbox', { name: /^Book 2/ }).check()
  await note(page, 'Book 2').fill('trained assassin')
  // The card reads the entry again from the database.
  await backToList(page)
  await openCharacter(page, 'Arya')
  await expect(note(page, 'My book')).toHaveValue('scared girl')
  await expect(note(page, 'Book 2')).toHaveValue('trained assassin')

  // Unchecked: the field goes; checked again: the note is back.
  await page.getByRole('checkbox', { name: 'My book' }).uncheck()
  await expect(note(page, 'My book')).toHaveCount(0)
  await backToList(page)
  await openCharacter(page, 'Arya')
  await expect(note(page, 'My book')).toHaveCount(0)
  await page.getByRole('checkbox', { name: 'My book' }).check()
  await expect(note(page, 'My book')).toHaveValue('scared girl')
  await backToList(page)

  // Back to one book: the notes hide; the book restored from Trash brings them back.
  await page.getByRole('link', { name: /Reading now/ }).click()
  await page.getByRole('link', { name: 'Edit Book 2' }).click()
  await page.getByRole('button', { name: 'Delete book' }).click()
  await expect(page.getByRole('heading', { name: 'Library' })).toBeVisible()
  await page.getByRole('link', { name: '‹ Characters' }).click()
  await openCharacter(page, 'Arya')
  await expect(page.getByText('Appears in')).toHaveCount(0)
  await expect(notes(page)).toHaveCount(0)
  await page.goto('./#/trash')
  await page.getByRole('button', { name: 'Restore Book 2' }).click()
  await expect(page.getByRole('status')).toContainText('restored')
  await page.goto('./#/')
  await openCharacter(page, 'Arya')
  await expect(note(page, 'My book')).toHaveValue('scared girl')
  await expect(note(page, 'Book 2')).toHaveValue('trained assassin')
})

test('merging duplicates keeps both notes of one book', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Arya')
  await backToList(page)
  await addCharacter(page, 'Arry')
  await backToList(page)
  await addSecondBook(page, 'Book 2')

  await openCharacter(page, 'Arya')
  await note(page, 'My book').fill('scared girl')
  // Saved before the next card opens.
  await backToList(page)
  await openCharacter(page, 'Arya')
  await expect(note(page, 'My book')).toHaveValue('scared girl')
  await backToList(page)
  await openCharacter(page, 'Arry')
  await note(page, 'My book').fill('a boy at the Wall')
  await page.getByRole('link', { name: 'Merge into…' }).click()
  await page.getByRole('searchbox', { name: 'Find the entry to keep' }).fill('Arya')
  await page.locator('.list').getByRole('button', { name: 'Arya' }).click()
  // No field conflicts: it merges at once and opens the kept card.
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Arya')
  await expect(note(page, 'My book')).toHaveValue('scared girl\n\na boy at the Wall')
})
