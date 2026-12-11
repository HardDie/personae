import type { Page } from '@playwright/test'
import { addCharacter, backToList, expect, open, relate, test } from './helpers.ts'

type Cy = {
  nodes: () => { data: (k: string) => string; renderedPosition: () => { x: number; y: number } }[]
  edges: () => { data: (k: string) => string }[]
}

/** Names drawn on the canvas, sorted. */
async function drawn(page: Page): Promise<string[]> {
  return page.locator('.canvas').evaluate((el) => {
    const cy = (el as unknown as { _cyreg?: { cy?: Cy } })._cyreg?.cy
    return (cy?.nodes() ?? []).map((n) => n.data('label')).sort()
  })
}

/** Words drawn on lines, sorted; empty words left out. */
async function words(page: Page): Promise<string[]> {
  return page.locator('.canvas').evaluate((el) => {
    const cy = (el as unknown as { _cyreg?: { cy?: Cy } })._cyreg?.cy
    return (cy?.edges() ?? []).map((e) => e.data('label')).filter(Boolean).sort()
  })
}

/** Taps a node by its label, the way a finger would. */
async function tapNode(page: Page, label: string): Promise<void> {
  await expect.poll(() => drawn(page)).toContain(label)
  const at = await page.locator('.canvas').evaluate((el, name) => {
    const cy = (el as unknown as { _cyreg: { cy: Cy } })._cyreg.cy
    return cy.nodes().find((n) => n.data('label') === name)!.renderedPosition()
  }, label)
  await page.locator('.canvas').click({ position: at })
}

/** From Home: a second book in the same series; it becomes the book read now. */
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

const graphLink = (page: Page) => page.getByRole('link', { name: 'Graph', exact: true })

test('the series graph opens from Home; a tap shows ties and opens the card', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Ned')
  await backToList(page)
  await addCharacter(page, 'Hodor')
  await backToList(page)
  // No relations yet: no link.
  await expect(graphLink(page)).toHaveCount(0)
  await addCharacter(page, 'Arya')
  await relate(page, 'Parent mother / father', 'Ned')
  await backToList(page)

  // Reading mode hides it with the other list controls.
  await page.getByRole('button', { name: 'Reading mode' }).click()
  await expect(graphLink(page)).toHaveCount(0)
  await page.getByRole('button', { name: 'Reading mode' }).click()

  await graphLink(page).click()
  await expect(page.getByRole('heading', { name: 'Graph · My book' })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Graph of all relations: My book' })).toBeVisible()
  // One book: no switch. Hodor has no relations and is drawn too.
  await expect(page.getByRole('button', { name: 'This book' })).toHaveCount(0)
  await expect.poll(() => drawn(page)).toEqual(['Arya', 'Hodor', 'Ned'])
  await expect.poll(() => words(page)).toEqual([])

  // A tap lights Arya up: her line gets its word, read from her side.
  await tapNode(page, 'Arya')
  await expect(page.locator('.picked strong')).toHaveText('Arya')
  await expect.poll(() => words(page)).toEqual(['parent'])
  // Hodor has no relations: no local graph to offer.
  await tapNode(page, 'Hodor')
  await expect(page.locator('.picked strong')).toHaveText('Hodor')
  await expect(page.getByRole('link', { name: 'Graph ›' })).toHaveCount(0)
  // Empty paper clears the pick.
  await page.locator('.canvas').click({ position: { x: 5, y: 5 } })
  await expect(page.locator('.picked')).toHaveCount(0)

  await tapNode(page, 'Ned')
  await expect.poll(() => words(page)).toEqual(['child'])
  await page.getByRole('link', { name: 'Graph ›' }).click()
  await expect(page.getByRole('heading', { name: 'Graph · Ned' })).toBeVisible()
  await page.goBack()
  await tapNode(page, 'Ned')
  await page.getByRole('link', { name: 'Open card ›' }).click()
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Ned')

  // Back to the graph, then Home.
  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Graph · My book' })).toBeVisible()
  await page.getByRole('link', { name: '‹ Characters' }).click()
  await expect(graphLink(page)).toBeVisible()
})

test('this book or the whole series; filters by line and kind', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Ned')
  await backToList(page)
  await addCharacter(page, 'Arya')
  await relate(page, 'Parent mother / father', 'Ned')
  await page.getByRole('link', { name: 'Relate' }).click()
  await page.getByRole('button', { name: 'Lives in' }).click()
  await page.getByRole('searchbox', { name: /^Find or add the other / }).fill('Winterfell')
  await page.getByRole('button', { name: /Add place “Winterfell”/ }).click()
  await backToList(page)

  await addSecondBook(page, 'Book two')
  await addCharacter(page, 'Jon')
  await relate(page, /^Friend/, 'Arya')
  await backToList(page)

  await graphLink(page).click()
  await expect(page.getByRole('heading', { name: 'Graph · Saga' })).toBeVisible()
  // The book read now first: only Jon appears in it.
  await expect(page.getByRole('button', { name: 'This book' })).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(() => drawn(page)).toEqual(['Jon'])
  await page.getByRole('button', { name: 'Whole series' }).click()
  await expect.poll(() => drawn(page)).toEqual(['Arya', 'Jon', 'Ned', 'Winterfell'])
  await expect(page.locator('.legend li')).toHaveText(['Family', 'Friends', 'Links'])

  // Lines: hiding Family keeps the people, drops the line.
  await page.getByRole('button', { name: 'Filter' }).click()
  await page.getByRole('button', { name: 'Family' }).click()
  await expect(page.getByRole('button', { name: 'Family' })).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('.legend li')).toHaveText(['Friends', 'Links'])
  await expect(page.getByRole('button', { name: 'Filter · 1' })).toBeVisible()
  await expect.poll(() => drawn(page)).toEqual(['Arya', 'Jon', 'Ned', 'Winterfell'])
  // Kinds: hiding places drops Winterfell.
  await page.getByRole('button', { name: 'Places' }).click()
  await expect.poll(() => drawn(page)).toEqual(['Arya', 'Jon', 'Ned'])
  await page.getByRole('button', { name: 'People' }).click()
  await expect(page.getByText('Nothing matches the filter.')).toBeVisible()

  // The choice is kept while the app runs.
  await page.getByRole('link', { name: '‹ Characters' }).click()
  await graphLink(page).click()
  await expect(page.getByText('Nothing matches the filter.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Whole series' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Filter · 3' }).click()
  await page.getByRole('button', { name: 'Clear filter' }).click()
  await expect.poll(() => drawn(page)).toEqual(['Arya', 'Jon', 'Ned', 'Winterfell'])

  // A relaunch resets it: the book read now, nothing hidden.
  await page.reload()
  await expect(page.getByRole('button', { name: 'This book' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: 'Filter', exact: true })).toBeVisible()
})

test('full screen shows only the graph; a button, Escape or Back leaves it', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Ned')
  await backToList(page)
  await addCharacter(page, 'Arya')
  await relate(page, 'Parent mother / father', 'Ned')
  await backToList(page)
  await graphLink(page).click()
  await expect.poll(() => drawn(page)).toEqual(['Arya', 'Ned'])

  const title = page.getByRole('heading', { name: 'Graph · My book' })
  const canvas = page.getByRole('img', { name: 'Graph of all relations: My book' })
  await page.getByRole('button', { name: 'Full screen' }).click()
  await expect(title).toHaveCount(0)
  // The graph covers the app header.
  type Doc = { elementFromPoint: (x: number, y: number) => { closest: (s: string) => unknown } | null }
  expect(await page.evaluate(() => (globalThis as unknown as { document: Doc }).document.elementFromPoint(20, 20)?.closest('.stage') != null)).toBe(true)
  await expect.poll(() => canvas.evaluate((el) => el.getBoundingClientRect().height)).toBe(800)
  // A tap still works in full screen.
  await tapNode(page, 'Arya')
  await expect(page.locator('.picked strong')).toHaveText('Arya')
  await page.getByRole('button', { name: 'Exit full screen' }).click()
  await expect(title).toBeVisible()

  await page.getByRole('button', { name: 'Full screen' }).click()
  await expect(title).toHaveCount(0)
  await page.goBack()
  await expect(title).toBeVisible()

  await page.getByRole('button', { name: 'Full screen' }).click()
  await expect(title).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(title).toBeVisible()
  // Leaving full screen took its own history step: Back now goes Home.
  await page.goBack()
  await expect(graphLink(page)).toBeVisible()
})
