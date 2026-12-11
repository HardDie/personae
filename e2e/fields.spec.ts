import { addCharacter, backToList, expect, open, openCharacter, setFields, test } from './helpers.ts'

test('a new book shows a short card; more fields are turned on in its settings', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Arya')

  // Always: name, notes, quick notes, relations. On by default: aliases, summary.
  await expect(page.getByPlaceholder('Nicknames')).toBeVisible()
  await expect(page.getByPlaceholder('One line')).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Notes' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Relate' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Add note' })).toBeVisible()
  for (const hidden of ['Status', 'Gender']) await expect(page.getByRole('combobox', { name: hidden })).toHaveCount(0)
  await expect(page.getByLabel('Tags')).toHaveCount(0)
  await expect(page.getByRole('textbox', { name: 'First seen at' })).toHaveCount(0)
  await expect(page.getByRole('textbox', { name: 'Appearance' })).toHaveCount(0)

  // "More fields…" opens the book's settings.
  await page.getByRole('link', { name: 'More fields…' }).click()
  await expect(page.getByRole('heading', { name: 'Card fields' })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Who is it' })).toBeChecked()
  await page.getByRole('checkbox', { name: 'Status' }).check()
  await page.getByRole('checkbox', { name: 'Tags' }).check()
  await expect(page.getByRole('checkbox', { name: 'Tags' })).toBeChecked()
  await page.goBack()

  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Arya')
  await page.getByRole('combobox', { name: 'Status' }).selectOption('dead')
  await page.getByLabel('Tags').fill('Stark')
  await page.getByLabel('Tags').press('Enter')
  await page.getByPlaceholder('One line').fill('Youngest daughter')
  await backToList(page)
  await addCharacter(page, 'Bran')
  await backToList(page)

  await expect(page.locator('.list .dead')).toHaveCount(1)
  await expect(page.locator('.list .summary')).toHaveText(['— Youngest daughter'])
  await page.getByRole('button', { name: 'Filter' }).click()
  await page.getByRole('combobox', { name: 'Tag' }).selectOption('Stark')
  await expect(page.locator('.list .name')).toHaveText(['Arya'])

  // Hiding fields hides their data, filters and sort; the tag filter is dropped.
  await setFields(page, ['Status', 'Tags', 'Who is it'], false)
  await expect(page.locator('.list .name')).toHaveText(['Arya', 'Bran'])
  await expect(page.getByRole('button', { name: 'Filter', exact: true })).toBeVisible()
  await expect(page.getByRole('combobox', { name: 'Tag' })).toHaveCount(0)
  await expect(page.getByRole('combobox', { name: 'Status' })).toHaveCount(0)
  await expect(page.locator('.list .dead')).toHaveCount(0)
  await expect(page.locator('.list .summary')).toHaveCount(0)
  await expect(page.getByRole('combobox', { name: 'Sort' }).locator('option')).toHaveText(['Name', 'Recently added', 'Recently viewed'])
  await openCharacter(page, 'Arya')
  await expect(page.getByRole('combobox', { name: 'Status' })).toHaveCount(0)
  await expect(page.getByPlaceholder('One line')).toHaveCount(0)
  await backToList(page)

  // Turned on again, the data is still there; the old filter is not.
  await setFields(page, ['Status', 'Tags', 'Who is it'])
  await expect(page.locator('.list .dead')).toHaveCount(1)
  await expect(page.locator('.list .summary')).toHaveText(['— Youngest daughter'])
  await expect(page.locator('.list .name')).toHaveText(['Arya', 'Bran'])
  await page.getByRole('button', { name: 'Filter', exact: true }).click()
  await expect(page.getByRole('combobox', { name: 'Tag' })).toHaveValue('')
  await openCharacter(page, 'Arya')
  await expect(page.getByRole('combobox', { name: 'Status' })).toHaveValue('dead')
  await expect(page.locator('.tags li')).toHaveText(['Stark×'])
})

test('first seen sort falls back to name while its field is hidden', async ({ page }) => {
  await open(page)
  await setFields(page, ['First seen'])
  for (const [name, place] of [['Bran', 'p. 9'], ['Arya', 'p. 30']]) {
    await addCharacter(page, name)
    await page.getByRole('textbox', { name: 'First seen at' }).fill(place)
    await backToList(page)
  }
  const sort = page.getByRole('combobox', { name: 'Sort' })
  await sort.selectOption('firstSeen')
  await expect(page.locator('.list .name')).toHaveText(['Bran', 'Arya'])

  await setFields(page, ['First seen'], false)
  await expect(sort).toHaveValue('name')
  await expect(page.locator('.list .name')).toHaveText(['Arya', 'Bran'])

  // The device keeps the chosen sort; it applies again once the field is back.
  await setFields(page, ['First seen'])
  await expect(sort).toHaveValue('firstSeen')
  await expect(page.locator('.list .name')).toHaveText(['Bran', 'Arya'])
})

test('"Enable all" turns every card field on', async ({ page }) => {
  await open(page)
  await page.getByRole('link', { name: /Reading now/ }).click()
  await page.getByRole('link', { name: 'Edit My book' }).click()
  const all = page.getByRole('button', { name: 'Enable all' })
  await all.click()
  for (const label of ['Status', 'Tags', 'First seen', 'Appearance']) {
    await expect(page.getByRole('checkbox', { name: label, exact: true })).toBeChecked()
  }
  await expect(all).toBeDisabled()

  // Turning one off makes the button available again.
  await page.getByRole('checkbox', { name: 'Age', exact: true }).uncheck()
  await expect(all).toBeEnabled()

  await page.getByRole('link', { name: '‹ Library' }).click()
  await page.getByRole('link', { name: '‹ Characters' }).click()
  await addCharacter(page, 'Arya')
  await expect(page.getByRole('combobox', { name: 'Status' })).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Appearance' })).toBeVisible()
})

test('every hint on the card fits a 390 px phone, for every kind', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Arya')
  await page.getByRole('link', { name: 'More fields…' }).click()
  await page.getByRole('button', { name: 'Enable all' }).click()
  await expect(page.getByRole('checkbox', { name: 'Tags' })).toBeChecked()
  await page.goBack()
  await expect(page.getByLabel('Tags')).toBeVisible()

  // e2e code is type-checked without the DOM library.
  type Field = { placeholder: string; clientWidth: number }
  type Win = {
    getComputedStyle(el: Field): { font: string; paddingLeft: string; paddingRight: string }
    document: { createElement(tag: 'canvas'): { getContext(t: '2d'): { font: string; measureText(s: string): { width: number } } } }
  }
  const clipped = (input: Field) => {
    const w = globalThis as unknown as Win
    const style = w.getComputedStyle(input)
    const ctx = w.document.createElement('canvas').getContext('2d')
    ctx.font = style.font
    const room = input.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
    return ctx.measureText(input.placeholder).width > room ? input.placeholder : ''
  }
  for (const kind of ['place', 'group', 'item', 'term', 'character']) {
    await page.getByRole('button', { name: /^Kind: / }).click()
    await page.getByRole('radio', { name: kind }).click()
    await expect(page.getByRole('button', { name: `Kind: ${kind}` })).toBeVisible()
    const inputs = page.locator('input[placeholder]')
    expect((await inputs.evaluateAll((all) => all.map((i) => (i as unknown as Field).placeholder))).length).toBeGreaterThan(2)
    for (const input of await inputs.all()) expect(await input.evaluate(clipped), kind).toBe('')
  }
})
