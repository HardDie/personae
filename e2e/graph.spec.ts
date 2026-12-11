import type { Page } from '@playwright/test'
import { addCharacter, backToList, expect, open, relate, test } from './helpers.ts'

/** Where Cytoscape drew a node, by its name, relative to the canvas; null until drawn. */
async function nodeAt(page: Page, name: string): Promise<{ x: number; y: number } | null> {
  return page.locator('.canvas').evaluate((el, label) => {
    type Node = { data: (k: string) => string; renderedPosition: () => { x: number; y: number } }
    const cy = (el as unknown as { _cyreg?: { cy?: { nodes: () => Node[] } } })._cyreg?.cy
    const node = cy?.nodes().find((n) => n.data('label').split('\n')[0] === label)
    return node ? node.renderedPosition() : null
  }, name)
}

/** Names drawn on the canvas, in any order. */
async function drawn(page: Page): Promise<string[]> {
  return page.locator('.canvas').evaluate((el) => {
    type Node = { data: (k: string) => string }
    const cy = (el as unknown as { _cyreg?: { cy?: { nodes: () => Node[] } } })._cyreg?.cy
    return (cy?.nodes() ?? []).map((n) => n.data('label').split('\n')[0]).sort()
  })
}

/** Taps a node the way a finger would: on the canvas, at the node. */
async function tapNode(page: Page, name: string): Promise<void> {
  await expect.poll(() => nodeAt(page, name)).not.toBeNull()
  const at = (await nodeAt(page, name))!
  await page.locator('.canvas').click({ position: at })
}

test('the graph opens from the card; a node opens its card', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Hoster')
  await backToList(page)
  await addCharacter(page, 'Catelyn')
  await relate(page, 'Parent mother / father', 'Hoster')
  await backToList(page)
  await addCharacter(page, 'Arya')
  await expect(page.getByRole('link', { name: 'Graph' })).toHaveCount(0)
  await relate(page, 'Parent mother / father', 'Catelyn')

  await page.getByRole('link', { name: 'Graph' }).click()
  await expect(page.getByRole('heading', { name: 'Graph · Arya' })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Graph of relations: Arya' })).toBeVisible()
  // One step only: Hoster is Catelyn's father, not Arya's.
  await expect.poll(() => drawn(page)).toEqual(['Arya', 'Catelyn'])
  await expect(page.locator('.legend li')).toHaveText(['Family'])

  await tapNode(page, 'Catelyn')
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Catelyn')

  // Back returns to the graph, then to Arya's card.
  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Graph · Arya' })).toBeVisible()
  await page.getByRole('link', { name: '‹ Arya' }).click()
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Arya')
})

test('the graph shows places with their kind; the family tree needs kinship', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Gendry')
  await backToList(page)
  await addCharacter(page, 'Arya')
  await relate(page, /^Friend/, 'Gendry')
  await page.getByRole('link', { name: 'Relate' }).click()
  await page.getByRole('button', { name: 'Lives in' }).click()
  await page.getByRole('searchbox', { name: /^Find or add the other / }).fill('Winterfell')
  await page.getByRole('button', { name: /Add place “Winterfell”/ }).click()
  await expect(page.getByRole('link', { name: 'Graph' })).toBeVisible()
  // A friend and a place are no family.
  await expect(page.getByRole('link', { name: 'Family tree' })).toHaveCount(0)

  await page.getByRole('link', { name: 'Graph' }).click()
  await expect.poll(() => drawn(page)).toEqual(['Arya', 'Gendry', 'Winterfell'])
  await expect(page.locator('.legend li')).toHaveText(['Friends', 'Links'])
  await page.getByRole('link', { name: '‹ Arya' }).click()

  await relate(page, 'Sibling sister / brother', 'Gendry')
  await page.getByRole('link', { name: 'Family tree' }).click()
  await expect(page.getByRole('heading', { name: 'Family tree · Arya' })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Family tree: Arya' })).toBeVisible()
  // Characters only: no Winterfell in the tree.
  await expect.poll(() => drawn(page)).toEqual(['Arya', 'Gendry'])
  await tapNode(page, 'Gendry')
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Gendry')
  await expect(page.getByRole('link', { name: 'Family tree' })).toBeVisible()
})

test('a place never offers a family tree', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Arya')
  await page.getByRole('link', { name: 'Relate' }).click()
  await page.getByRole('button', { name: 'Lives in' }).click()
  await page.getByRole('searchbox', { name: /^Find or add the other / }).fill('Winterfell')
  await page.getByRole('button', { name: /Add place “Winterfell”/ }).click()
  await page.locator('.relations').getByRole('link', { name: /Winterfell/ }).click()
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Winterfell')
  await expect(page.getByRole('link', { name: 'Graph' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Family tree' })).toHaveCount(0)
})
