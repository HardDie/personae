import { test as base, expect, type BrowserContext, type Page } from '@playwright/test'

function watch(page: Page, errors: string[]): void {
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('dialog', (d) => d.accept())
}

/**
 * `test` that fails on any uncaught page error and accepts confirm() dialogs.
 * `newDevice()` opens an extra browser profile (a second phone); every profile
 * is closed when the test ends.
 */
export const test = base.extend<{ guard: void; newDevice: () => Promise<Page> }>({
  guard: [
    async ({ context }, use) => {
      const errors: string[] = []
      context.on('page', (page) => watch(page, errors))
      await use()
      expect(errors).toEqual([])
    },
    { auto: true },
  ],
  newDevice: async ({ browser }, use) => {
    const contexts: BrowserContext[] = []
    const errors: string[] = []
    await use(async () => {
      const context = await browser.newContext({ acceptDownloads: true })
      contexts.push(context)
      const page = await context.newPage()
      watch(page, errors)
      return page
    })
    await Promise.all(contexts.map((c) => c.close()))
    expect(errors).toEqual([])
  },
})

export { expect }

/**
 * Opens the app with a fresh profile and hides the install banner. The library
 * starts empty; `book` adds a first book through the welcome screen.
 */
export async function open(page: Page, book: string | null = 'My book'): Promise<void> {
  await page.goto('./')
  await page.getByRole('button', { name: 'Later' }).click()
  if (book !== null) await addFirstBook(page, book)
}

/** From the welcome screen: adds the first book and lands on its characters. */
export async function addFirstBook(page: Page, title: string): Promise<void> {
  await page.getByRole('link', { name: 'Add book or TV show' }).click()
  await page.getByPlaceholder('e.g. A Clash of Kings').fill(title)
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(page.locator('.reading')).toContainText(title)
}

export async function addCharacter(page: Page, name: string): Promise<void> {
  await page.getByRole('searchbox', { name: 'Find or add a character' }).fill(name)
  await page.getByRole('button', { name: `Add “${name}”` }).click()
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue(name)
}

export async function backToList(page: Page): Promise<void> {
  await page.getByRole('link', { name: '‹ All characters' }).click()
}

/** Opens a character from the home list (not from the "Recent" strip). */
export async function openCharacter(page: Page, name: string | RegExp): Promise<void> {
  await page.locator('.list').getByRole('link', { name }).click()
}

/** Opens the quick-note box in the card's bottom bar, types and saves. */
export async function addNote(page: Page, text: string, place?: string): Promise<void> {
  await page.getByRole('button', { name: 'Add note' }).click()
  await page.getByRole('textbox', { name: 'Quick note' }).fill(text)
  if (place !== undefined) await page.getByRole('textbox', { name: 'Page or chapter' }).fill(place)
  await page.getByRole('button', { name: 'Save note' }).click()
  await expect(page.getByRole('button', { name: 'Add note' })).toBeVisible()
}

/** Chip texts in the card's Relations section, e.g. "Mother Catelyn". */
export function chips(page: Page) {
  return page.locator('.relations .chips a')
}

/** On a card: Relate → type → pick an existing entry by name. Back on the card after. */
export async function relate(page: Page, type: RegExp | string, other: string): Promise<void> {
  await page.getByRole('link', { name: 'Relate' }).click()
  await page.getByRole('button', { name: type }).click()
  const find = page.getByRole('searchbox', { name: /^Find or add the other / })
  await expect(find).toBeFocused()
  await find.fill(other)
  // The button may end with a kind marker: "Winterfell place".
  const escaped = other.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  await page.locator('.list').getByRole('button', { name: new RegExp(`^${escaped}(?: (?:place|group|item|term))?$`) }).click()
  await expect(page.getByRole('link', { name: 'Relate' })).toBeVisible()
}

/**
 * From Home: turns optional card fields on (or off) for the book being read,
 * then returns to Home. `work` is the book's title in the library; its edit button opens it.
 */
export async function setFields(page: Page, labels: string[], on = true, work = 'My book'): Promise<void> {
  await page.getByRole('link', { name: /Reading now/ }).click()
  await page.getByRole('link', { name: `Edit ${work}` }).click()
  for (const label of labels) {
    const box = page.getByRole('checkbox', { name: label, exact: true })
    await box.setChecked(on)
    await expect(box).toBeChecked({ checked: on })
  }
  await page.getByRole('link', { name: '‹ Library' }).click()
  await page.getByRole('link', { name: '‹ Characters' }).click()
}
