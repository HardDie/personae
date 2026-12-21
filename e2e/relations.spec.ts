import { addCharacter, addNote, backToList, chips, expect, open, openCharacter, relate, setFields, test } from './helpers.ts'

test('relate two characters; both cards show it, gendered by the other one', async ({ page }) => {
  await open(page)
  await setFields(page, ['Gender'])
  await addCharacter(page, 'Catelyn')
  await page.getByRole('combobox', { name: 'Gender' }).selectOption('female')
  await backToList(page)
  await addCharacter(page, 'Arya')
  await expect(page.locator('.relations')).toHaveCount(0)

  await page.getByRole('link', { name: 'Relate' }).click()
  await expect(page.getByRole('heading', { name: 'Who is this to Arya?' })).toBeVisible()
  await page.getByRole('button', { name: 'Parent mother / father' }).click()
  await expect(page.locator('.chosen')).toContainText('Parent of Arya')
  await page.getByRole('searchbox', { name: 'Find or add the other character' }).fill('cat')
  await expect(page.locator('.list button')).toHaveText(['Catelyn'])
  await page.locator('.list').getByRole('button', { name: 'Catelyn' }).click()

  // Back on Arya's card: Catelyn is her mother.
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Arya')
  await expect(chips(page)).toHaveText(['Mother Catelyn'])

  // The chip opens Catelyn; Arya's gender is unknown, so she is a "child".
  await chips(page).first().click()
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Catelyn')
  await expect(chips(page)).toHaveText(['Child Arya'])

  await chips(page).first().click()
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Arya')
  await page.getByRole('combobox', { name: 'Gender' }).selectOption('female')
  await backToList(page)
  await openCharacter(page, 'Catelyn')
  await expect(chips(page)).toHaveText(['Daughter Arya'])
  await page.reload()
  await expect(chips(page)).toHaveText(['Daughter Arya'])
})

test('custom type, add a new character from the picker, no duplicates', async ({ page }) => {
  await open(page)
  await setFields(page, ['First seen'])
  await addCharacter(page, 'Brienne')
  await addNote(page, 'Tall', 'p. 5')

  await page.getByRole('link', { name: 'Relate' }).click()
  await page.getByRole('button', { name: 'Custom type…' }).click()
  await expect(page.getByRole('combobox', { name: 'Their role' })).toBeFocused()
  await page.getByRole('combobox', { name: 'Their role' }).fill('liege')
  await page.getByRole('combobox', { name: "Brienne's role" }).fill('sworn sword')
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('searchbox', { name: 'Find or add the other character' }).fill('Catelyn')
  await page.getByRole('button', { name: 'Add “Catelyn”' }).click()
  await expect(chips(page)).toHaveText(['Liege Catelyn'])

  await chips(page).first().click()
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Catelyn')
  await expect(chips(page)).toHaveText(['Sworn sword Brienne'])
  // New characters from the picker get "first seen" like on Home.
  await expect(page.getByRole('textbox', { name: 'First seen at' })).toHaveValue('p. 5')

  // The same fact from the other end is not added twice; the custom words are suggested.
  await page.getByRole('link', { name: 'Relate' }).click()
  await page.getByRole('button', { name: 'Custom type…' }).click()
  await expect(page.locator('#custom-words option')).toHaveCount(2)
  await page.getByRole('combobox', { name: 'Their role' }).fill('Sworn sword')
  await page.getByRole('combobox', { name: "Catelyn's role" }).fill('liege')
  await page.getByRole('button', { name: 'Next' }).click()
  await page.locator('.list').getByRole('button', { name: 'Brienne' }).click()
  await expect(page.getByRole('status')).toContainText('Already linked')
  await expect(chips(page)).toHaveText(['Sworn sword Brienne'])

  // A custom type used in the series is offered both ways; one tap picks both words.
  await page.getByRole('link', { name: 'Relate' }).click()
  const used = page.locator('.used button')
  await expect(used).toHaveText(['Liege↔ sworn sword', 'Sworn sword↔ liege'])
  await used.filter({ hasText: /^Sworn sword/ }).click()
  await page.getByRole('searchbox', { name: 'Find or add the other character' }).fill('Podrick')
  await page.getByRole('button', { name: 'Add “Podrick”' }).click()
  await expect(chips(page)).toHaveText(['Sworn sword Brienne', 'Sworn sword Podrick'])
})

test('edit type, note and work scope; remove with undo; deleted characters hide chips', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Jaime')
  await backToList(page)
  // A second book makes a series, so the work scope shows.
  await page.getByRole('link', { name: /Reading now/ }).click()
  await page.getByRole('button', { name: 'Add book or TV show' }).click()
  await page.getByPlaceholder('e.g. A Clash of Kings').fill('Book 2')
  await page.getByRole('combobox', { name: 'Shares characters with' }).selectOption({ label: 'My book' })
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await page.getByRole('link', { name: '‹ Characters' }).click()
  await addCharacter(page, 'Brienne')
  await relate(page, /^Enemy/, 'Jaime')
  await expect(chips(page)).toHaveText(['Enemy Jaime'])

  await page.getByRole('button', { name: 'Edit relation Enemy Jaime' }).click()
  await page.getByRole('combobox', { name: 'Relation type' }).selectOption('friend')
  await page.getByRole('textbox', { name: 'Relation note' }).fill('sworn')
  await page.getByRole('combobox', { name: 'From work' }).selectOption({ label: 'Book 2' })
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(chips(page)).toHaveText(['Friend Jaime sworn · from Book 2'])
  await page.reload()
  await expect(chips(page)).toHaveText(['Friend Jaime sworn · from Book 2'])

  await page.getByRole('button', { name: 'Edit relation Friend Jaime' }).click()
  await page.getByRole('button', { name: 'Remove relation' }).click()
  await expect(page.locator('.relations')).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(chips(page)).toHaveText(['Friend Jaime sworn · from Book 2'])

  // Deleting Jaime hides the chip; undo brings both back.
  await chips(page).first().click()
  await expect(chips(page)).toHaveText(['Friend Brienne sworn · from Book 2'])
  await page.getByRole('button', { name: 'Delete character' }).click()
  await openCharacter(page, 'Brienne')
  await expect(page.locator('.relations')).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Jaime')
  await expect(chips(page)).toHaveText(['Friend Brienne sworn · from Book 2'])
})

test('picker search scrolls the header away, like Home', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Winterfell')
  await backToList(page)
  await addCharacter(page, 'Arya')

  await page.getByRole('link', { name: 'Relate' }).click()
  await page.getByRole('button', { name: 'Lives in' }).click()
  const search = page.getByRole('searchbox', { name: /^Find or add the other / })
  await search.fill('Win')
  // The results start at the top of the screen; the back link and role scroll out of view.
  await expect.poll(() => page.locator('.results').evaluate((el) => Math.abs(Math.round(el.getBoundingClientRect().top)))).toBe(0)
  await expect(page.locator('.list button').first()).toBeInViewport()
  await expect(page.locator('.chosen')).not.toBeInViewport()

  // Clearing the field brings the header back.
  await search.fill('')
  await expect.poll(() => page.evaluate('window.scrollY')).toBe(0)
  await expect(page.locator('.chosen')).toBeInViewport()
})
