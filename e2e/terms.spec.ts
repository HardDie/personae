import { addCharacter, backToList, chips, expect, open, openCharacter, relate, setFields, test } from './helpers.ts'
import type { Page } from '@playwright/test'

/** On a card: tap the kind marker and pick another kind. */
async function setKind(page: Page, from: string, to: string): Promise<void> {
  await page.getByRole('button', { name: `Kind: ${from}` }).click()
  await page.getByRole('radio', { name: to }).click()
  await expect(page.getByRole('button', { name: `Kind: ${to}` })).toBeVisible()
}

test('kinds: change on the card, tabs appear, add from a tab, search all kinds', async ({ page }) => {
  await open(page)
  await setFields(page, ['Status'])
  await addCharacter(page, 'Arya')
  // A character card keeps its fields; the marker is small and quiet.
  await expect(page.getByRole('combobox', { name: 'Status' })).toBeVisible()
  await backToList(page)
  await addCharacter(page, 'Winterfell')
  await expect(page.getByRole('button', { name: 'Delete character' })).toBeVisible()
  await setKind(page, 'character', 'place')
  // Places skip the character-only fields.
  await expect(page.getByRole('combobox', { name: 'Status' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Delete place' })).toBeVisible()
  await page.getByRole('link', { name: '‹ All places' }).click()

  // Kind tabs appear once a second kind exists, after Notes; People stays the default.
  const tabs = page.getByRole('tab')
  await expect(tabs).toHaveText(['People', 'Notes', 'Places'])
  await expect(page.getByRole('tab', { name: 'People' })).toHaveAttribute('aria-selected', 'true')
  await expect(page.locator('.list .name')).toHaveText(['Arya'])

  // A new entry takes the kind of its tab.
  await page.getByRole('tab', { name: 'Places' }).click()
  await expect(page.locator('.list .name')).toHaveText(['Winterfell'])
  await page.getByRole('searchbox', { name: 'Find or add a place' }).fill('Castle Black')
  await page.getByRole('button', { name: 'Add place “Castle Black”' }).click()
  await expect(page.getByRole('button', { name: 'Kind: place' })).toBeVisible()
  await page.getByRole('link', { name: '‹ All places' }).click()
  await expect(page.getByRole('tab', { name: 'Places' })).toHaveAttribute('aria-selected', 'true')
  await expect(page.locator('.list .name')).toHaveText(['Castle Black', 'Winterfell'])

  // Search covers every kind and marks the non-people.
  await page.getByRole('tab', { name: 'People' }).click()
  await page.getByRole('searchbox', { name: 'Find or add a character' }).fill('e')
  await expect(page.locator('.list a')).toHaveText(['Castle Black place', 'Winterfell place'])

  // Add many on the Places tab adds places.
  await page.getByRole('searchbox', { name: 'Find or add a character' }).fill('')
  await page.getByRole('tab', { name: 'Places' }).click()
  await page.getByRole('link', { name: 'Add many' }).click()
  await expect(page.getByRole('heading', { name: 'Add many places' })).toBeVisible()
  await page.getByRole('textbox', { name: 'Names, one per line' }).fill('The Wall\nKing’s Landing')
  await page.getByRole('button', { name: 'Add 2 places' }).click()
  await expect(page.getByRole('status')).toContainText('Added 2 places')
  await expect(page.locator('.list .name')).toHaveCount(4)

  // A character can become a character again; the tab goes away with its last entry.
  await page.reload()
  await expect(page.getByRole('tab', { name: 'People' })).toHaveAttribute('aria-selected', 'true')
  await page.getByRole('tab', { name: 'Places' }).click()
  for (const name of ['Castle Black', 'King’s Landing', 'The Wall', 'Winterfell']) {
    await openCharacter(page, name)
    await setKind(page, 'place', 'character')
    await backToList(page)
  }
  await expect(page.getByRole('tab')).toHaveText(['People', 'Notes'])
  await expect(page.locator('.list .name')).toHaveCount(5)
})

test('links: lives in, located in, from both ends; the picker adds the right kind', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Winterfell')
  await setKind(page, 'character', 'place')
  await page.getByRole('link', { name: '‹ All places' }).click()
  await addCharacter(page, 'Arya')

  await relate(page, 'Lives in', 'Winterfell')
  await expect(chips(page)).toHaveText(['Lives in Winterfell'])
  await chips(page).first().click()
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Winterfell')
  await expect(chips(page)).toHaveText(['Home of Arya'])

  // On a place, links come first; a new entry from "Located in" is a place.
  await page.getByRole('link', { name: 'Relate' }).click()
  await expect(page.locator('h2').first()).toHaveText('Links · Winterfell…')
  await page.getByRole('button', { name: 'Located in' }).click()
  await expect(page.locator('.chosen')).toContainText('Winterfell located in…')
  await page.getByRole('searchbox', { name: 'Find or add the other place' }).fill('The North')
  await page.getByRole('button', { name: 'Add place “The North”' }).click()
  await expect(chips(page)).toHaveText(['Home of Arya', 'Located in The North'])
  await chips(page).nth(1).click()
  await expect(page.getByRole('button', { name: 'Kind: place' })).toBeVisible()
  await expect(chips(page)).toHaveText(['Contains Winterfell'])

  // The editor lists links with the card's own words.
  await page.getByRole('button', { name: 'Edit relation Contains Winterfell' }).click()
  await expect(page.getByRole('combobox', { name: 'Relation type' })).toHaveValue('located-in')
  await page.getByRole('button', { name: 'Done' }).click()

  // From a character, "Owns" adds an item.
  await page.getByRole('link', { name: '‹ All places' }).click()
  await openCharacter(page, 'Arya')
  await page.getByRole('link', { name: 'Relate' }).click()
  await page.getByRole('button', { name: 'Owns' }).click()
  await page.getByRole('searchbox', { name: 'Find or add the other item' }).fill('Needle')
  await page.getByRole('button', { name: 'Add item “Needle”' }).click()
  await expect(chips(page)).toHaveText(['Owns Needle', 'Lives in Winterfell'])
  await chips(page).first().click()
  await expect(page.getByRole('button', { name: 'Kind: item' })).toBeVisible()
  await expect(chips(page)).toHaveText(['Owned by Arya'])
})

test('a group card lists its members and adds new ones', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Arya')
  await backToList(page)
  await addCharacter(page, 'House Stark')
  await expect(page.locator('.members')).toHaveCount(0)
  await setKind(page, 'character', 'group')

  const members = page.locator('.members .chips a')
  await expect(page.getByRole('heading', { name: 'Members' })).toBeVisible()
  await page.getByRole('link', { name: 'Add member' }).click()
  // The type step is skipped.
  await expect(page.locator('.chosen')).toContainText('House Stark has member…')
  await page.getByRole('searchbox', { name: 'Find or add the other character' }).fill('Arya')
  await page.locator('.list').getByRole('button', { name: 'Arya', exact: true }).click()
  await expect(members).toHaveText(['Arya'])

  await page.getByRole('link', { name: 'Add member' }).click()
  await page.getByRole('searchbox', { name: 'Find or add the other character' }).fill('Bran')
  await page.getByRole('button', { name: 'Add “Bran”' }).click()
  await expect(page.getByRole('heading', { name: 'Members (2)' })).toBeVisible()
  await expect(members).toHaveText(['Arya', 'Bran'])
  // Other links stay in Relations.
  await relate(page, /^Enemy/, 'Arya')
  await expect(chips(page)).toHaveText(['Enemy Arya'])

  await members.first().click()
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Arya')
  await expect(chips(page)).toHaveText(['Enemy House Stark', 'Member of House Stark'])

  // From a character, "Member of" adds a group.
  await page.getByRole('link', { name: 'Relate' }).click()
  await page.getByRole('button', { name: 'Member of' }).click()
  await page.getByRole('searchbox', { name: 'Find or add the other group' }).fill('Faceless Men')
  await page.getByRole('button', { name: 'Add group “Faceless Men”' }).click()
  await expect(chips(page)).toHaveText(['Enemy House Stark', 'Member of Faceless Men', 'Member of House Stark'])
})
