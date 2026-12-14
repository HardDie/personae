import type { Page } from '@playwright/test'
import { addCharacter, addNote, backToList, expect, open, test } from './helpers.ts'

/** Texts of the notes on screen, newest first. */
const noteTexts = (page: Page) =>
  expect.poll(() => page.locator('.log .note').evaluateAll((els) => els.map((e) => (e as unknown as { value: string }).value)))

const notesTab = (page: Page) => page.getByRole('tab', { name: 'Notes' })

/** From Home: a separate book, read now. */
async function addOtherBook(page: Page, title: string): Promise<void> {
  await page.getByRole('link', { name: /Reading now/ }).click()
  await page.getByRole('button', { name: 'Add book or TV show' }).click()
  await page.getByPlaceholder('e.g. A Clash of Kings').fill(title)
  await page.getByRole('combobox', { name: 'Shares characters with' }).selectOption({ label: 'Nothing — new set of characters' })
  await page.getByRole('checkbox', { name: 'I am reading it now' }).setChecked(true)
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await page.getByRole('link', { name: '‹ Characters' }).click()
  await expect(page.locator('.reading')).toContainText(title)
}

test('the Notes tab: add, edit, clear; the place is shared with character notes', async ({ page }) => {
  await open(page, 'Dune')
  // The tab bar shows from the start: People and Notes.
  await expect(page.getByRole('tab')).toHaveText(['People', 'Notes'])

  // A character note sets the place; the Notes tab starts from it.
  await addCharacter(page, 'Paul')
  await addNote(page, 'Has visions', 'ch. 3')
  await backToList(page)

  await notesTab(page).click()
  await expect(notesTab(page)).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByText('No notes yet.')).toBeVisible()
  // No find field, no character list, no sort.
  await expect(page.getByRole('searchbox')).toHaveCount(0)
  await expect(page.locator('.list')).toHaveCount(0)
  await expect(page.getByRole('combobox', { name: 'Sort' })).toHaveCount(0)

  await page.getByRole('button', { name: 'Add note' }).click()
  await expect(page.getByRole('textbox', { name: 'Quick note' })).toBeFocused()
  await expect(page.getByRole('textbox', { name: 'Page or chapter' })).toHaveValue('ch. 3')
  await page.getByRole('textbox', { name: 'Quick note' }).fill('The spice must flow')
  await page.getByRole('button', { name: 'Save note' }).click()
  await addNote(page, 'Who is the Kwisatz Haderach?', 'ch. 5')
  await noteTexts(page).toEqual(['Who is the Kwisatz Haderach?', 'The spice must flow'])
  await expect(page.locator('.log .where')).toHaveText(['ch. 5', 'ch. 3'])
  await expect(page.getByText('No notes yet.')).toHaveCount(0)

  // The place typed here carries over to the next character note.
  await page.getByRole('tab', { name: 'People' }).click()
  await page.locator('.list').getByRole('link', { name: 'Paul' }).click()
  await page.getByRole('button', { name: 'Add note' }).click()
  await expect(page.getByRole('textbox', { name: 'Page or chapter' })).toHaveValue('ch. 5')
  await page.getByRole('button', { name: 'Close' }).click()
  // Book notes are not character notes.
  await noteTexts(page).toEqual(['Has visions'])
  await backToList(page)

  // Edit and clear work in place.
  await expect(page.getByRole('tab', { name: 'People' })).toHaveAttribute('aria-selected', 'true')
  await notesTab(page).click()
  const newest = page.getByRole('textbox', { name: 'Note', exact: true }).first()
  await newest.fill('Paul is the Kwisatz Haderach')
  await newest.blur()
  await noteTexts(page).toEqual(['Paul is the Kwisatz Haderach', 'The spice must flow'])
  const oldest = page.getByRole('textbox', { name: 'Note', exact: true }).nth(1)
  await oldest.fill('')
  await oldest.blur()
  await noteTexts(page).toEqual(['Paul is the Kwisatz Haderach'])

  // Kept after a reload; the tab is back on People.
  await page.reload()
  await expect(page.getByRole('tab', { name: 'People' })).toHaveAttribute('aria-selected', 'true')
  await notesTab(page).click()
  await noteTexts(page).toEqual(['Paul is the Kwisatz Haderach'])
})

test('each book has its own notes', async ({ page }) => {
  await open(page, 'Dune')
  await notesTab(page).click()
  await addNote(page, 'Desert planet')

  await addOtherBook(page, 'Emma')
  await expect(notesTab(page)).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByText('No notes yet.')).toBeVisible()
  await addNote(page, 'Highbury')
  await noteTexts(page).toEqual(['Highbury'])

  await page.getByRole('link', { name: /Reading now/ }).click()
  await page.getByRole('button', { name: /^Dune/ }).click()
  await expect(page.locator('.reading')).toContainText('Dune')
  await noteTexts(page).toEqual(['Desert planet'])
})

test('reading mode keeps the Notes tab', async ({ page }) => {
  await open(page, 'Dune')
  await addCharacter(page, 'Paul')
  await backToList(page)
  await page.getByRole('button', { name: 'Reading mode' }).click()
  await expect(page.getByRole('tab')).toHaveText(['People', 'Notes'])

  await notesTab(page).click()
  await addNote(page, 'Spice is blue', 'p. 80')
  await noteTexts(page).toEqual(['Spice is blue'])
  await page.getByRole('tab', { name: 'People' }).click()
  await expect(page.locator('.list .name')).toHaveText(['Paul'])
})

test('book notes travel in a backup', async ({ page }) => {
  await open(page, 'Dune')
  await notesTab(page).click()
  await addNote(page, 'Desert planet', 'p. 1')

  await page.getByRole('link', { name: 'Settings' }).click()
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save backup file' }).click()])
  const file = test.info().outputPath('backup.json')
  await download.saveAs(file)

  // Clear the note, then bring it back with "Replace all".
  await page.goto('./#/')
  await notesTab(page).click()
  const note = page.getByRole('textbox', { name: 'Note', exact: true })
  await note.fill('')
  await note.blur()
  await expect(page.getByText('No notes yet.')).toBeVisible()

  await page.getByRole('link', { name: 'Settings' }).click()
  await page.locator('input[type=file]').setInputFiles(file)
  await page.getByRole('button', { name: 'Replace all' }).click()
  await expect(page.getByRole('status')).toHaveText('All data replaced with the backup.')
  await page.goto('./#/')
  await notesTab(page).click()
  await noteTexts(page).toEqual(['Desert planet'])
  await expect(page.locator('.log .where')).toHaveText(['p. 1'])
})
