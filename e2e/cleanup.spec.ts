import { addCharacter, backToList, chips, expect, open, openCharacter, relate, test } from './helpers.ts'
import type { Page } from '@playwright/test'

async function openTrash(page: Page, count: number): Promise<void> {
  await page.getByRole('link', { name: 'Settings' }).click()
  await page.getByRole('link', { name: count ? `Open Trash (${count})` : 'Open Trash' }).click()
  await expect(page.getByRole('heading', { name: 'Trash' })).toBeVisible()
}

test('trash: a deleted character comes back', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Ghost')
  await page.getByRole('button', { name: 'Delete character' }).click()
  await expect(page.locator('.list li')).toHaveCount(0)

  await openTrash(page, 1)
  await expect(page.locator('li')).toHaveText([/Ghost\s*30 days left\s*Restore/])
  await page.getByRole('button', { name: 'Restore Ghost' }).click()
  await expect(page.getByRole('status')).toContainText('“Ghost” restored')
  await expect(page.getByText('Trash is empty.')).toBeVisible()

  await page.getByRole('link', { name: '‹ Settings' }).click()
  await page.getByRole('link', { name: '‹ All characters' }).click()
  await expect(page.locator('.list .name')).toHaveText(['Ghost'])
})

test('trash: a deleted book comes back with the entries deleted with it', async ({ page }) => {
  await open(page, 'Dune')
  await addCharacter(page, 'Paul')
  await backToList(page)
  await addCharacter(page, 'Jessica')
  await backToList(page)
  await addCharacter(page, 'Extra')
  // Deleted on its own before the book: it must not come back with it.
  await page.getByRole('button', { name: 'Delete character' }).click()

  await page.getByRole('link', { name: /Reading now/ }).click()
  await page.getByRole('link', { name: 'Edit Dune' }).click()
  await page.getByRole('button', { name: 'Delete book' }).click()
  await expect(page.getByText('Add the book or TV show you are reading.')).toBeVisible()
  await page.getByRole('link', { name: '‹ Characters' }).click()
  await expect(page.getByRole('heading', { name: 'Welcome' })).toBeVisible()

  // Entries deleted with the book do not show as rows of their own.
  await openTrash(page, 1)
  await expect(page.locator('li')).toHaveText([/Dune\s*Book · with 2 entries · 30 days left/])
  await page.getByRole('button', { name: 'Restore Dune' }).click()
  await expect(page.getByRole('status')).toContainText('“Dune” restored with 2 entries')
  // The character deleted on its own shows up now that its series is back.
  await expect(page.locator('li')).toHaveText([/Extra\s*30 days left/])

  await page.getByRole('link', { name: '‹ Settings' }).click()
  await page.getByRole('link', { name: '‹ All characters' }).click()
  await expect(page.locator('.reading')).toContainText('Dune')
  await expect(page.locator('.list .name')).toHaveText(['Jessica', 'Paul'])
})

test('trash: a book alone in its series does not repeat its title', async ({ page }) => {
  await open(page, 'Dune')
  await addCharacter(page, 'Ghost')
  await page.getByRole('button', { name: 'Delete character' }).click()

  await page.getByRole('link', { name: /Reading now/ }).click()
  await page.getByRole('button', { name: 'Add book or TV show' }).click()
  await page.getByPlaceholder('e.g. A Clash of Kings').fill('Second story')
  await page.getByRole('combobox', { name: 'Shares characters with' }).selectOption({ label: 'Nothing — new set of characters' })
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await page.getByRole('link', { name: 'Edit Second story' }).click()
  await page.getByRole('button', { name: 'Delete book' }).click()

  // Two series are around, so rows name theirs; the book's series has its own title.
  await openTrash(page, 2)
  await expect(page.locator('li .meta')).toHaveText(['Book · 30 days left', 'Dune · 30 days left'])
})

test('merge: pick values on conflicts, names and relations move, undo', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Arya')
  await backToList(page)
  await addCharacter(page, 'Jon')
  await page.getByRole('textbox', { name: 'Who is it' }).fill('a bastard')
  await page.getByRole('textbox', { name: 'Notes' }).fill('Knows nothing.')
  await backToList(page)
  await addCharacter(page, 'Stranger')
  await page.getByRole('textbox', { name: 'Who is it' }).fill('a hooded man')
  await page.getByRole('textbox', { name: 'Notes' }).fill('Seen at the gate.')
  await relate(page, /^Friend/, 'Arya')

  await page.getByRole('link', { name: 'Merge into…' }).click()
  await expect(page.getByRole('heading', { name: 'Merge “Stranger” into…' })).toBeVisible()
  await expect(page.locator('.list button')).toHaveText(['Arya', 'Jon'])
  await page.getByRole('searchbox', { name: 'Find the entry to keep' }).fill('jo')
  await page.locator('.list').getByRole('button', { name: 'Jon' }).click()

  // Only the field both have filled differently is asked about.
  await expect(page.getByRole('heading', { name: 'Merge into “Jon”' })).toBeVisible()
  await expect(page.locator('legend')).toHaveText(['Who is it', 'Notes'])
  const who = page.getByRole('group', { name: 'Who is it' })
  await expect(who.getByRole('radio', { name: /^Jon/ })).toBeChecked()
  await who.getByRole('radio', { name: /^Stranger/ }).check()
  await page.getByRole('group', { name: 'Notes' }).getByRole('radio', { name: 'Both, joined' }).check()
  await page.getByRole('button', { name: 'Merge', exact: true }).click()

  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Jon')
  await expect(page.getByRole('status')).toContainText('Merged into “Jon”')
  await expect(page.getByRole('textbox', { name: 'Who is it' })).toHaveValue('a hooded man')
  await expect(page.getByRole('textbox', { name: 'Also known as' })).toHaveValue('Stranger')
  await expect(page.getByRole('textbox', { name: 'Notes' })).toHaveValue('Knows nothing.\n\nSeen at the gate.')
  await expect(chips(page)).toHaveText(['Friend Arya'])

  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Stranger')
  await expect(chips(page)).toHaveText(['Friend Arya'])
  await backToList(page)
  await expect(page.locator('.list .name')).toHaveText(['Arya', 'Jon', 'Stranger'])
  await openCharacter(page, 'Jon')
  await expect(page.getByRole('textbox', { name: 'Who is it' })).toHaveValue('a bastard')
  await expect(chips(page)).toHaveCount(0)
})

test('merge: no conflicts merges at once and stays out of Trash', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Jon')
  await backToList(page)
  await addCharacter(page, 'Lord Snow')
  await page.getByRole('textbox', { name: 'Who is it' }).fill('the new commander')

  await page.getByRole('link', { name: 'Merge into…' }).click()
  await page.locator('.list').getByRole('button', { name: 'Jon' }).click()
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Jon')
  await expect(page.getByRole('textbox', { name: 'Who is it' })).toHaveValue('the new commander')
  await expect(page.getByRole('textbox', { name: 'Also known as' })).toHaveValue('Lord Snow')
  await backToList(page)
  await expect(page.locator('.list .name')).toHaveText(['Jon'])

  await openTrash(page, 0)
  await expect(page.getByText('Trash is empty.')).toBeVisible()
})

test('the "Who is it" example fits the kind', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Mill')
  const who = page.getByRole('textbox', { name: 'Who is it' })
  await expect(who).toHaveAttribute('placeholder', "One line: the innkeeper's daughter")
  await page.getByRole('button', { name: 'Kind: character' }).click()
  await page.getByRole('radio', { name: 'place' }).click()
  await expect(who).toHaveAttribute('placeholder', 'One line: the old mill by the river')
  await page.getByRole('button', { name: 'Kind: place' }).click()
  await page.getByRole('radio', { name: 'item' }).click()
  await expect(who).toHaveAttribute('placeholder', "One line: the hero's sword")
})

test('undo right after deleting a book brings it back', async ({ page }) => {
  await open(page, 'Dune')
  await addCharacter(page, 'Paul')
  await backToList(page)
  await page.getByRole('link', { name: /Reading now/ }).click()
  await page.getByRole('link', { name: 'Edit Dune' }).click()
  await page.getByRole('button', { name: 'Delete book' }).click()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('textbox', { name: 'Title' })).toHaveValue('Dune')
  await page.getByRole('link', { name: '‹ Library' }).click()
  await page.getByRole('link', { name: '‹ Characters' }).click()
  await expect(page.locator('.list .name')).toHaveText(['Paul'])
})
