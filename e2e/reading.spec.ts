import type { Page } from '@playwright/test'
import { addCharacter, addNote, backToList, expect, open, openCharacter, setFields, test } from './helpers.ts'

/** Texts of the quick notes, as shown (newest first). */
const noteTexts = (page: Page) =>
  expect.poll(() => page.locator('.log .note').evaluateAll((els) => els.map((e) => (e as unknown as { value: string }).value)))

test('quick notes remember the place; first seen uses it', async ({ page }) => {
  await open(page)
  await setFields(page, ['First seen'])
  await addCharacter(page, 'Arya')
  await expect(page.getByRole('textbox', { name: 'First seen at' })).toHaveValue('')

  await addNote(page, 'Has a direwolf', 'p. 12')
  await addNote(page, 'Learns the sword', 'p. 40')
  await noteTexts(page).toEqual(['Learns the sword', 'Has a direwolf'])
  await expect(page.locator('.log .where')).toHaveText(['p. 40', 'p. 12'])

  // A new character is first seen at the last place; the note field starts there too.
  await backToList(page)
  await addCharacter(page, 'Sansa')
  await expect(page.getByRole('textbox', { name: 'First seen at' })).toHaveValue('p. 40')
  await page.getByRole('button', { name: 'Add note' }).click()
  await expect(page.getByRole('textbox', { name: 'Quick note' })).toBeFocused()
  await expect(page.getByRole('textbox', { name: 'Quick note' })).toHaveValue('')
  await expect(page.getByRole('textbox', { name: 'Page or chapter' })).toHaveValue('p. 40')
  await page.getByRole('button', { name: 'Close' }).click()

  // Clearing a note's text removes it.
  await backToList(page)
  await openCharacter(page, /Arya/)
  const first = page.getByRole('textbox', { name: 'Note', exact: true }).first()
  await first.fill('')
  await first.blur()
  await noteTexts(page).toEqual(['Has a direwolf'])
  await page.reload()
  await noteTexts(page).toEqual(['Has a direwolf'])
})

test('structured fields and tags autosave and suggest', async ({ page }) => {
  await open(page)
  await setFields(page, ['Status', 'Gender', 'Race / species', 'Age', 'Occupation', 'Location', 'Tags'])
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
  await openCharacter(page, /Eddard Stark/)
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

const LONG_NOTE = 'Sails from Braavos with a coin and a new name, and nobody on the ship knows who she is. '.repeat(3) + '\nThen\nmore\nlines'

/** The note shows whole: its box is as tall as its text. */
/** Quick note texts as stored in IndexedDB; the list shows a note before its write ends. */
function storedNotes(page: Page): Promise<string[]> {
  type Req<T> = { result: T; error: unknown; onsuccess: () => void; onerror: () => void }
  type Idb = { close: () => void; transaction: (s: string) => { objectStore: (s: string) => { getAll: () => Req<unknown[]> } } }
  return page.evaluate(
    () =>
      new Promise<string[]>((resolve, reject) => {
        const open = (globalThis as unknown as { indexedDB: { open: (n: string) => Req<Idb> } }).indexedDB.open('personae')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const idb = open.result
          const all = idb.transaction('entries').objectStore('entries').getAll()
          all.onerror = () => reject(all.error)
          all.onsuccess = () => {
            idb.close()
            resolve((all.result as { log?: { text: string }[] }[]).flatMap((e) => (e.log ?? []).map((n) => n.text)))
          }
        }
      }),
  )
}

async function expectWholeNote(page: Page): Promise<void> {
  const note = page.locator('.log .note').first()
  const fits = () => note.evaluate((e) => e.scrollHeight <= e.clientHeight + 1 && e.clientHeight > 100)
  await expect.poll(fits).toBe(true)
}

test('a long quick note is not cut', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Arya')
  await addNote(page, LONG_NOTE)
  await expectWholeNote(page)
})

test('a long quick note is not cut without field-sizing', async ({ page }) => {
  // Firefox and older Safari lack `field-sizing: content`; the card grows the box itself.
  await page.addInitScript(`
    const supports = CSS.supports.bind(CSS)
    CSS.supports = (...args) => (args[0] === 'field-sizing' ? false : supports(...args))
    document.addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style')
      style.textContent = 'textarea { field-sizing: fixed !important; }'
      document.head.append(style)
    })
  `)
  await open(page)
  await addCharacter(page, 'Arya')
  await addNote(page, LONG_NOTE)
  await expectWholeNote(page)
  await expect.poll(() => storedNotes(page)).toContain(LONG_NOTE)
  await page.reload()
  await expectWholeNote(page)
})
