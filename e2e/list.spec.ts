import { addCharacter, backToList, expect, open, openCharacter, relate, setFields, test } from './helpers.ts'

const names = '.list .name'

test('sort is remembered, filters reset on relaunch', async ({ page }) => {
  await open(page)
  await setFields(page, ['Status', 'Tags'])
  for (const name of ['Bran', 'Arya', 'Ned']) {
    await addCharacter(page, name)
    if (name === 'Ned') await page.getByRole('combobox', { name: 'Status' }).selectOption('dead')
    if (name !== 'Bran') {
      await page.getByLabel('Tags').fill('Stark')
      await page.getByLabel('Tags').press('Enter')
    }
    await backToList(page)
  }
  await expect(page.locator(names)).toHaveText(['Arya', 'Bran', 'Ned'])

  await page.getByRole('combobox', { name: 'Sort' }).selectOption('added')
  await expect(page.locator(names)).toHaveText(['Ned', 'Arya', 'Bran'])

  await page.getByRole('button', { name: 'Filter' }).click()
  await page.getByRole('combobox', { name: 'Tag' }).selectOption('Stark')
  await expect(page.locator(names)).toHaveText(['Ned', 'Arya'])
  await page.getByRole('combobox', { name: 'Status' }).selectOption('dead')
  await expect(page.locator(names)).toHaveText(['Ned'])
  await expect(page.getByRole('button', { name: 'Filter · 2' })).toBeVisible()

  // The filter survives a visit to a card.
  await openCharacter(page, 'Ned')
  await backToList(page)
  await expect(page.locator(names)).toHaveText(['Ned'])

  await page.reload()
  await expect(page.getByRole('combobox', { name: 'Sort' })).toHaveValue('added')
  await expect(page.locator(names)).toHaveText(['Ned', 'Arya', 'Bran'])
  await expect(page.getByRole('button', { name: 'Filter', exact: true })).toBeVisible()
})

test('recently viewed strip and sort', async ({ page }) => {
  await open(page)
  for (const name of ['Arya', 'Bran', 'Cersei']) {
    await addCharacter(page, name)
    await backToList(page)
  }
  await openCharacter(page, 'Arya')
  await backToList(page)
  await openCharacter(page, 'Bran')
  await backToList(page)

  const recent = page.getByRole('region', { name: 'Recently viewed' }).getByRole('link')
  await expect(recent).toHaveText(['Bran', 'Arya', 'Cersei'])
  await page.getByRole('combobox', { name: 'Sort' }).selectOption('viewed')
  await expect(page.locator(names)).toHaveText(['Bran', 'Arya', 'Cersei'])

  await recent.filter({ hasText: 'Cersei' }).click()
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Cersei')
  await backToList(page)
  await expect(recent).toHaveText(['Cersei', 'Bran', 'Arya'])

  // Hidden while searching.
  await page.getByRole('searchbox', { name: 'Find or add a character' }).fill('a')
  await expect(recent).toHaveCount(0)
})

test('bulk add skips names that exist', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Eddard Stark')
  await backToList(page)

  await page.getByRole('link', { name: 'Add many' }).click()
  await page.getByRole('textbox', { name: 'Names, one per line' }).fill('- Arya Stark\nBran Stark\n\neddard stark\nArya Stark\n')
  await expect(page.locator('.new li')).toHaveText(['Arya Stark', 'Bran Stark'])
  await expect(page.locator('.existing li')).toHaveText(['eddard stark'])
  await page.getByRole('button', { name: 'Add 2 characters' }).click()

  await expect(page.getByText('Added 2 characters')).toBeVisible()
  await expect(page.locator(names)).toHaveText(['Arya Stark', 'Bran Stark', 'Eddard Stark'])
})

test('search tolerates typos and the other alphabet', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Tyrion Lannister')
  await backToList(page)
  await addCharacter(page, 'Джон Сноу')
  await backToList(page)

  const search = page.getByRole('searchbox', { name: 'Find or add a character' })
  await search.fill('Тирион')
  await expect(page.locator(names)).toHaveText(['Tyrion Lannister'])
  await search.fill('Lanister')
  await expect(page.locator(names)).toHaveText(['Tyrion Lannister'])
  await search.fill('jon')
  await expect(page.locator(names)).toHaveText(['Джон Сноу'])
  // Not an exact name, so adding is still offered.
  await expect(page.getByRole('button', { name: 'Add “jon”' })).toBeVisible()
})

test('find field and Add note sit in a bottom bar', async ({ page }) => {
  await open(page)
  const viewport = page.viewportSize()!
  const bar = await page.getByRole('searchbox', { name: 'Find or add a character' }).boundingBox()
  expect(bar!.y + bar!.height).toBeGreaterThan(viewport.height - 80)

  await addCharacter(page, 'Arya')
  const button = await page.getByRole('button', { name: 'Add note' }).boundingBox()
  expect(button!.y + button!.height).toBeGreaterThan(viewport.height - 80)
})

test('every sort option fits a 390 px phone, in both languages, with Graph shown', async ({ page }) => {
  await open(page)
  await setFields(page, ['First seen'])
  await addCharacter(page, 'Leto')
  await backToList(page)
  await addCharacter(page, 'Paul')
  await relate(page, 'Parent mother / father', 'Leto')
  await backToList(page)
  await expect(page.getByRole('link', { name: 'Graph', exact: true })).toBeVisible()

  // e2e code is type-checked without the DOM library.
  type Select = { clientWidth: number; options: ArrayLike<{ text: string }> }
  type Win = {
    getComputedStyle(el: Select): { font: string; paddingLeft: string; paddingRight: string }
    document: { createElement(tag: 'canvas'): { getContext(t: '2d'): { font: string; measureText(s: string): { width: number } } } }
  }
  const clipped = (select: Select) => {
    const w = globalThis as unknown as Win
    const style = w.getComputedStyle(select)
    const ctx = w.document.createElement('canvas').getContext('2d')
    ctx.font = style.font
    // The drop-down arrow takes about 24 px of the content box.
    const room = select.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - 24
    return Array.from(select.options).map((o) => o.text).filter((text) => ctx.measureText(text).width > room)
  }
  const fontsReady = () => page.evaluate(() => (globalThis as unknown as { document: { fonts: { ready: Promise<unknown> } } }).document.fonts.ready.then(() => true))
  const sort = page.locator('.controls select')
  await expect(sort.locator('option')).toHaveCount(4)
  await fontsReady()
  expect(await sort.evaluate(clipped)).toEqual([])

  await page.getByRole('link', { name: 'Settings' }).click()
  await page.getByRole('radio', { name: 'Русский' }).check()
  await page.goto('./#/')
  await expect(sort.locator('option').nth(1)).toHaveText('По добавлению')
  await expect(page.getByRole('link', { name: 'Граф', exact: true })).toBeVisible()
  await fontsReady()
  expect(await sort.evaluate(clipped)).toEqual([])
})

test('search scrolls the results to the top of the screen', async ({ page }) => {
  await open(page)
  const many = Array.from({ length: 40 }, (_, i) => `Person ${String(i + 1).padStart(2, '0')}`)
  await page.goto('./#/bulk')
  await page.getByRole('textbox', { name: 'Names, one per line' }).fill(many.join('\n'))
  await page.getByRole('button', { name: 'Add 40 characters' }).click()
  await expect(page.locator(names)).toHaveCount(40)

  await page.evaluate('window.scrollTo(0, document.body.scrollHeight)')
  const bottom = await page.evaluate('window.scrollY')
  expect(bottom).toBeGreaterThan(0)

  const search = page.getByRole('searchbox', { name: 'Find or add a character' })
  await search.fill('Person 03')
  await expect(page.locator(names).first()).toHaveText('Person 03')
  // The results start at the top of the screen; the header scrolls out of view.
  await expect.poll(() => page.locator('.results').evaluate((el) => Math.round(el.getBoundingClientRect().top))).toBe(0)
  await expect(page.locator(names).first()).toBeInViewport()
  await expect(page.getByRole('link', { name: 'Personae' })).not.toBeInViewport()

  // Clearing the field returns to the same place in the list.
  await search.fill('')
  await expect(page.locator(names)).toHaveCount(40)
  await expect.poll(() => page.evaluate('window.scrollY')).toBe(bottom)
})

test('search on a short list still scrolls the header away', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Harry')
  await backToList(page)
  await expect(page.locator(names)).toHaveCount(1)

  const search = page.getByRole('searchbox', { name: 'Find or add a character' })

  await search.fill('Ha')
  await expect.poll(() => page.locator('.results').evaluate((el) => Math.round(el.getBoundingClientRect().top))).toBe(0)
  await expect(page.locator(names).first()).toBeInViewport()
})
