import type { Page } from '@playwright/test'
import { addCharacter, backToList, expect, open, test } from './helpers.ts'

const PICKER = 'What are you reading now?'

/** From Home: adds a separate book; `reading` sets the "I am reading it now" box. */
async function addBook(page: Page, title: string, reading: boolean): Promise<void> {
  await page.getByRole('link', { name: /Reading now/ }).click()
  await page.getByRole('button', { name: 'Add book or TV show' }).click()
  await page.getByPlaceholder('e.g. A Clash of Kings').fill(title)
  await page.getByRole('combobox', { name: 'Shares characters with' }).selectOption({ label: 'Nothing — new set of characters' })
  await page.getByRole('checkbox', { name: 'I am reading it now' }).setChecked(reading)
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(page.getByRole('button', { name: new RegExp(title) })).toBeVisible()
  await page.getByRole('link', { name: '‹ Characters' }).click()
}

/** From Home: opens the book's screen through the library pencil. */
async function editBook(page: Page, title: string): Promise<void> {
  await page.getByRole('link', { name: /Reading now/ }).click()
  await page.getByRole('link', { name: `Edit ${title}` }).click()
}

async function setStatus(page: Page, title: string, status: string): Promise<void> {
  await editBook(page, title)
  await page.getByRole('radio', { name: status, exact: true }).check()
  await expect(page.getByRole('radio', { name: status, exact: true })).toBeChecked()
  await page.getByRole('link', { name: '‹ Library' }).click()
  await page.getByRole('link', { name: '‹ Characters' }).click()
}

test('the book screen sets the reading status by hand', async ({ page }) => {
  await open(page, 'Dune')
  await addBook(page, 'Emma', false)

  // The add form's box decides: checked → Reading, unchecked → New.
  await editBook(page, 'Dune')
  const status = page.getByRole('radiogroup', { name: 'Status' })
  await expect(status.getByRole('radio')).toHaveCount(4)
  await expect(page.getByRole('radio', { name: 'Reading', exact: true })).toBeChecked()
  await page.getByRole('link', { name: '‹ Library' }).click()
  await page.getByRole('link', { name: 'Edit Emma' }).click()
  await expect(page.getByRole('radio', { name: 'New', exact: true })).toBeChecked()

  // Picking a book in the library does not change its status.
  await page.getByRole('link', { name: '‹ Library' }).click()
  await page.getByRole('button', { name: /Emma/ }).click()
  await expect(page.locator('.reading')).toContainText('Emma')
  await editBook(page, 'Emma')
  await expect(page.getByRole('radio', { name: 'New', exact: true })).toBeChecked()

  // Finished keeps the book current, and survives a reload.
  await page.getByRole('radio', { name: 'Finished' }).check()
  await expect(page.locator('.now')).toHaveText('Reading now')
  // The chip lights up once the save is done; reloading earlier loses it.
  await expect(page.locator('.status label.on')).toHaveText('Finished')
  await page.reload()
  await expect(page.getByRole('radio', { name: 'Finished' })).toBeChecked()
  await page.getByRole('link', { name: '‹ Library' }).click()
  await page.getByRole('link', { name: '‹ Characters' }).click()
  await expect(page.locator('.reading')).toContainText('Emma')
})

test('a fresh launch asks which Reading book it is', async ({ page }) => {
  await open(page, 'Dune')
  await addCharacter(page, 'Paul')
  await backToList(page)
  await addBook(page, 'Emma', true)
  await addBook(page, 'Ulysses', false)

  // Two Reading books: the picker lists them, the last read first.
  await page.reload()
  await expect(page.getByRole('heading', { name: PICKER })).toBeVisible()
  const choices = page.locator('.picker li button')
  await expect(choices).toHaveCount(2)
  await expect(choices.nth(0)).toContainText('Emma')
  await expect(choices.nth(0)).toContainText('last read')
  await expect(choices.nth(1)).toContainText('Dune')
  await expect(page.getByRole('searchbox', { name: 'Find or add a character' })).toHaveCount(0)

  // Picking one opens its characters.
  await choices.nth(1).click()
  await expect(page.locator('.reading')).toContainText('Dune')
  await expect(page.locator('.list .name')).toHaveText(['Paul'])

  // Moving around the app does not ask again.
  await page.getByRole('link', { name: /Reading now/ }).click()
  await page.getByRole('link', { name: '‹ Characters' }).click()
  await expect(page.getByRole('heading', { name: PICKER })).toHaveCount(0)
  await expect(page.locator('.reading')).toContainText('Dune')

  // The library link answers too; Dune is now first.
  await page.reload()
  await expect(page.locator('.picker li button').nth(0)).toContainText('Dune')
  await page.getByRole('link', { name: 'Open the library' }).click()
  await expect(page.getByRole('heading', { name: 'Library' })).toBeVisible()
  await page.getByRole('button', { name: /Ulysses/ }).click()
  await expect(page.locator('.reading')).toContainText('Ulysses')

  // A deep link never asks, nor does Home after it.
  await page.goto('./#/settings')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
  await page.getByRole('link', { name: '‹ All characters' }).click()
  await expect(page.locator('.reading')).toContainText('Ulysses')
  await expect(page.getByRole('heading', { name: PICKER })).toHaveCount(0)
})

test('no picker with one Reading book or none', async ({ page }) => {
  await open(page, 'Dune')
  await addBook(page, 'Emma', false)

  // One Reading book: Home opens at once.
  await page.reload()
  await expect(page.locator('.reading')).toContainText('Dune')
  await expect(page.getByRole('heading', { name: PICKER })).toHaveCount(0)

  // None Reading: Home still opens at once.
  await setStatus(page, 'Dune', 'Paused')
  await page.reload()
  await expect(page.locator('.reading')).toContainText('Dune')
  await expect(page.getByRole('heading', { name: PICKER })).toHaveCount(0)

  // Two again: now it asks.
  await setStatus(page, 'Emma', 'Reading')
  await setStatus(page, 'Dune', 'Reading')
  await page.reload()
  await expect(page.getByRole('heading', { name: PICKER })).toBeVisible()
})

test('the library shows each status and filters by it', async ({ page }) => {
  await open(page, 'Dune')

  // One book: nothing to filter.
  await page.getByRole('link', { name: /Reading now/ }).click()
  await expect(page.getByRole('group', { name: 'Show' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Dune/ })).toContainText('Book · Reading')
  await page.getByRole('link', { name: '‹ Characters' }).click()

  await addBook(page, 'Emma', false)
  await addBook(page, 'Ulysses', false)
  await setStatus(page, 'Ulysses', 'Paused')

  await page.getByRole('link', { name: /Reading now/ }).click()
  const chipRow = page.getByRole('group', { name: 'Show' })
  await expect(chipRow.getByRole('button')).toHaveText(['All 3', 'Reading 1', 'Paused 1', 'New 1'])
  await expect(chipRow.getByRole('button', { name: 'All 3' })).toHaveAttribute('aria-pressed', 'true')

  await chipRow.getByRole('button', { name: 'Paused 1' }).click()
  await expect(chipRow.getByRole('button', { name: 'Paused 1' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.line .title')).toHaveText(['Ulysses'])
  await expect(page.getByRole('button', { name: /Ulysses/ })).toContainText('Book · Paused')

  // The choice holds while the app runs, even when the last such book changes.
  await setStatusFromLibrary(page, 'Ulysses', 'Finished')
  await expect(chipRow.getByRole('button')).toHaveText(['All 3', 'Reading 1', 'Paused 0', 'Finished 1', 'New 1'])
  await expect(page.locator('.line .title')).toHaveCount(0)
  await chipRow.getByRole('button', { name: 'Finished 1' }).click()
  await expect(page.locator('.line .title')).toHaveText(['Ulysses'])

  // A relaunch shows all again.
  await page.reload()
  await expect(chipRow.getByRole('button', { name: 'All 3' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.line .title')).toHaveText(['Dune', 'Emma', 'Ulysses'])
})

/** From the library: sets a book's status on its screen and comes back. */
async function setStatusFromLibrary(page: Page, title: string, status: string): Promise<void> {
  await page.getByRole('link', { name: `Edit ${title}` }).click()
  await page.getByRole('radio', { name: status, exact: true }).check()
  await expect(page.getByRole('radio', { name: status, exact: true })).toBeChecked()
  await page.getByRole('link', { name: '‹ Library' }).click()
}

test('a fresh launch ends reading mode, so the picker asks', async ({ page }) => {
  await open(page, 'Dune')
  await addBook(page, 'Emma', true)
  await page.getByRole('button', { name: 'Reading mode' }).click()
  await expect(page.getByRole('heading', { name: 'Emma' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: PICKER })).toBeVisible()
  await page.locator('.picker li button').filter({ hasText: 'Dune' }).click()
  await expect(page.getByRole('button', { name: 'Reading mode' })).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByRole('link', { name: /Reading now/ })).toContainText('Dune')
})
