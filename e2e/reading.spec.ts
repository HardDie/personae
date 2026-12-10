import type { Page } from '@playwright/test'
import { addCharacter, backToList, expect, open, test } from './helpers.ts'

/** Texts of the quick notes, as shown (newest first). */
const noteTexts = (page: Page) =>
  expect.poll(() => page.locator('.log .note').evaluateAll((els) => els.map((e) => (e as unknown as { value: string }).value)))

test('quick notes remember the place; first seen uses it', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Arya')
  await expect(page.getByRole('textbox', { name: 'First seen at' })).toHaveValue('')

  await page.getByRole('textbox', { name: 'Quick note' }).fill('Has a direwolf')
  await page.getByRole('textbox', { name: 'Page or chapter' }).fill('p. 12')
  await page.getByRole('button', { name: 'Add note' }).click()
  await page.getByRole('textbox', { name: 'Quick note' }).fill('Learns the sword')
  await page.getByRole('textbox', { name: 'Page or chapter' }).fill('p. 40')
  await page.getByRole('button', { name: 'Add note' }).click()
  await expect(page.getByRole('textbox', { name: 'Quick note' })).toHaveValue('')
  await noteTexts(page).toEqual(['Learns the sword', 'Has a direwolf'])
  await expect(page.locator('.log .where')).toHaveText(['p. 40', 'p. 12'])

  // A new character is first seen at the last place; the note field starts there too.
  await backToList(page)
  await addCharacter(page, 'Sansa')
  await expect(page.getByRole('textbox', { name: 'First seen at' })).toHaveValue('p. 40')
  await expect(page.getByRole('textbox', { name: 'Page or chapter' })).toHaveValue('p. 40')

  // Clearing a note's text removes it.
  await backToList(page)
  await page.getByRole('link', { name: /Arya/ }).click()
  const first = page.getByRole('textbox', { name: 'Note', exact: true }).first()
  await first.fill('')
  await first.blur()
  await noteTexts(page).toEqual(['Has a direwolf'])
  await page.reload()
  await noteTexts(page).toEqual(['Has a direwolf'])
})

test('structured fields and tags autosave and suggest', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Eddard Stark')
  await page.getByRole('combobox', { name: 'Status' }).selectOption('dead')
  await page.getByRole('combobox', { name: 'Gender' }).selectOption('male')
  await page.getByLabel('Race / species').fill('Human')
  await page.getByRole('textbox', { name: 'Age', exact: true }).fill('about 35')
  await page.getByRole('textbox', { name: 'Occupation' }).fill('Lord of Winterfell')
  await page.getByRole('textbox', { name: 'Location' }).fill('Winterfell')
  const tag = page.getByLabel('Tags')
  await tag.fill('House Stark')
  await tag.press('Enter')
  await tag.fill('main')
  await tag.press('Enter')
  await tag.fill('extra')
  await tag.press('Enter')
  await page.getByRole('button', { name: 'Remove tag extra' }).click()
  await expect(page.locator('.tags li')).toHaveText(['House Stark×', 'main×'])
  await backToList(page)
  await expect(page.locator('.list .dead')).toHaveCount(1)

  await page.reload()
  await page.getByRole('link', { name: /Eddard Stark/ }).click()
  await expect(page.getByRole('combobox', { name: 'Status' })).toHaveValue('dead')
  await expect(page.getByRole('combobox', { name: 'Gender' })).toHaveValue('male')
  await expect(page.getByLabel('Race / species')).toHaveValue('Human')
  await expect(page.getByRole('textbox', { name: 'Age', exact: true })).toHaveValue('about 35')
  await expect(page.getByRole('textbox', { name: 'Occupation' })).toHaveValue('Lord of Winterfell')
  await expect(page.getByRole('textbox', { name: 'Location' })).toHaveValue('Winterfell')
  await expect(page.locator('.tags li')).toHaveText(['House Stark×', 'main×'])

  // A second character gets the series' tags and races as suggestions.
  await backToList(page)
  await addCharacter(page, 'Robb Stark')
  await expect(page.locator('#tag-options option')).toHaveCount(2)
  await expect(page.locator('#race-options option')).toHaveAttribute('value', 'Human')
})
