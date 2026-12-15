import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { addCharacter, backToList, expect, open, relate, test } from './helpers.ts'

/** Runs axe on the page as it is; fails with a short list of what broke. */
async function audit(page: Page, screen: string): Promise<void> {
  // Let fonts and transitions settle: axe reads computed colours.
  await page.evaluate(() => (globalThis as unknown as { document: { fonts: { ready: Promise<unknown> } } }).document.fonts.ready)
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  const found = violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)
  expect(found, `axe on ${screen}`).toEqual([])
}

/** From Home: adds a second book that is read too, so the launch picker shows. */
async function addReadingBook(page: Page, title: string): Promise<void> {
  await page.getByRole('link', { name: /Reading now/ }).click()
  await page.getByRole('button', { name: 'Add book or TV show' }).click()
  await page.getByPlaceholder('e.g. A Clash of Kings').fill(title)
  await page.getByRole('combobox', { name: 'Shares characters with' }).selectOption({ label: 'Nothing — new set of characters' })
  await page.getByRole('checkbox', { name: 'I am reading it now' }).setChecked(true)
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(page.getByRole('button', { name: new RegExp(title) })).toBeVisible()
}

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`${scheme === 'dark' ? 'night' : 'light'} theme`, () => {
    test.use({ colorScheme: scheme })

    test('a11y: welcome, home, notes tab, card, relate, add many', async ({ page }) => {
      await open(page, null)
      await audit(page, 'welcome')

      await page.getByRole('link', { name: 'Add book or TV show' }).click()
      await page.getByPlaceholder('e.g. A Clash of Kings').fill('Dune')
      await page.getByRole('button', { name: 'Add', exact: true }).click()
      await expect(page.locator('.reading')).toContainText('Dune')
      await audit(page, 'empty home')

      await addCharacter(page, 'Paul')
      await audit(page, 'card')
      await page.getByRole('link', { name: 'Relate' }).click()
      await audit(page, 'relate picker')
      await page.goto('./#/')
      await addCharacter(page, 'Jessica')
      await backToList(page)
      await page.getByRole('button', { name: /^Filter/ }).click()
      await audit(page, 'home with list')

      await page.getByRole('tab', { name: 'Notes' }).click()
      await audit(page, 'empty notes tab')
      await page.getByRole('button', { name: 'Add note' }).click()
      await page.getByRole('textbox', { name: 'Quick note' }).fill('The spice must flow')
      await page.getByRole('textbox', { name: 'Page or chapter' }).fill('p. 3')
      await audit(page, 'notes tab with the composer open')
      await page.getByRole('button', { name: 'Save note' }).click()
      await audit(page, 'notes tab with a note')
      await page.getByRole('tab', { name: 'People' }).click()

      await page.getByRole('button', { name: 'Reading mode' }).click()
      await audit(page, 'home in reading mode')
      await page.evaluate('document.exitFullscreen()')
      await expect(page.getByRole('button', { name: 'Full screen' })).toBeVisible()
      await audit(page, 'home in reading mode with the fullscreen button')
      await page.getByRole('button', { name: 'Reading mode' }).click()

      await page.getByRole('link', { name: 'Add many' }).click()
      await audit(page, 'add many')
    })

    test('a11y: library, book, settings, trash, launch picker', async ({ page }) => {
      await open(page, 'Dune')
      await addCharacter(page, 'Paul')
      await page.getByRole('button', { name: 'Delete character' }).click()
      await addReadingBook(page, 'Emma')
      await audit(page, 'library')
      await page.getByRole('group', { name: 'Show' }).getByRole('button', { name: /^Reading/ }).click()
      await audit(page, 'library with a status chip on')

      await page.getByRole('link', { name: 'Edit Dune' }).click()
      await audit(page, 'book')

      await page.goto('./#/settings')
      await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
      await audit(page, 'settings')

      // "Replace all" keeps a copy; Settings then shows it.
      const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save backup file' }).click()])
      const file = test.info().outputPath('backup.json')
      await download.saveAs(file)
      await page.locator('input[type=file]').setInputFiles(file)
      await page.getByRole('button', { name: 'Replace all' }).click()
      await expect(page.getByRole('heading', { name: 'Copy before import' })).toBeVisible()
      await audit(page, 'settings with a copy before import')

      await page.getByRole('link', { name: /Open Trash/ }).click()
      await expect(page.getByRole('heading', { name: 'Trash' })).toBeVisible()
      await audit(page, 'trash')

      await page.goto('./#/')
      await page.reload()
      await expect(page.getByText('What are you reading now?')).toBeVisible()
      await audit(page, 'launch picker')
    })

    test('a11y: series order switch, year and story order', async ({ page }) => {
      await open(page, 'Dune')
      await page.getByRole('link', { name: /Reading now/ }).click()
      await page.getByRole('button', { name: 'Add book or TV show' }).click()
      await page.getByPlaceholder('e.g. A Clash of Kings').fill('Dune Messiah')
      await page.getByRole('combobox', { name: 'Shares characters with' }).selectOption({ label: 'Dune' })
      await page.getByPlaceholder('e.g. A Song of Ice and Fire').fill('Dune Chronicles')
      await page.getByRole('button', { name: 'Add', exact: true }).click()
      await page.getByRole('link', { name: 'Edit Dune Messiah' }).click()
      await page.getByRole('textbox', { name: 'Release year' }).fill('1969')
      await page.getByRole('textbox', { name: 'Story order' }).fill('2')
      await audit(page, 'book with year and story order')
      const year = page.getByRole('textbox', { name: 'Release year' })
      await year.fill('19x')
      await year.blur()
      await expect(page.getByText(/Enter a whole year/)).toBeVisible()
      await audit(page, 'book with a wrong year')

      await page.getByRole('link', { name: '‹ Library' }).click()
      await page.getByRole('group', { name: 'Order of Dune Chronicles' }).getByRole('button', { name: 'By story' }).click()
      await audit(page, 'library with the series order switch')
    })

    test('a11y: card with edition names', async ({ page }) => {
      await open(page, 'Dune')
      await page.getByRole('link', { name: /Reading now/ }).click()
      await page.getByRole('link', { name: 'Edit Dune' }).click()
      for (const label of ['English', 'German']) {
        await page.getByRole('textbox', { name: 'New edition' }).fill(label)
        await page.getByRole('button', { name: 'Add', exact: true }).click()
      }
      await page.getByRole('link', { name: '‹ Library' }).click()
      await page.getByRole('link', { name: '‹ Characters' }).click()
      await addCharacter(page, 'Paul')
      await expect(page.getByRole('textbox', { name: 'Name · English' })).toHaveValue('Paul')
      await audit(page, 'card with edition names folded')
      await page.getByText('Other editions').click()
      await expect(page.getByRole('textbox', { name: 'Name in German' })).toBeVisible()
      await audit(page, 'card with other editions open')
    })

    test('a11y: graph and family tree', async ({ page }) => {
      await open(page, 'Dune')
      await addCharacter(page, 'Leto')
      await backToList(page)
      await addCharacter(page, 'Paul')
      await relate(page, 'Parent mother / father', 'Leto')
      await page.getByRole('link', { name: 'Graph' }).click()
      await expect(page.locator('.canvas canvas').first()).toBeVisible()
      await audit(page, 'graph')
      await page.getByRole('link', { name: '‹ Paul' }).click()
      await page.getByRole('link', { name: 'Family tree' }).click()
      await expect(page.locator('.canvas canvas').first()).toBeVisible()
      await audit(page, 'family tree')

      await page.goto('./#/')
      await page.getByRole('link', { name: 'Graph', exact: true }).click()
      await expect(page.locator('.canvas canvas').first()).toBeVisible()
      await page.getByRole('button', { name: 'Filter' }).click()
      await page.getByRole('button', { name: 'Family' }).click()
      await audit(page, 'series graph with filter')
      // Clearing the filter redraws on a new instance; the filtered one also has 2 nodes.
      const canvas = page.locator('.canvas')
      type Drawn = { _cyreg?: { cy?: { nodes: () => unknown[] } } }
      await canvas.evaluate((el) => {
        ;(globalThis as unknown as { filteredCy?: unknown }).filteredCy = (el as unknown as Drawn)._cyreg?.cy
      })
      await page.getByRole('button', { name: 'Clear filter' }).click()
      await expect
        .poll(() =>
          canvas.evaluate((el) => {
            const cy = (el as unknown as Drawn)._cyreg?.cy
            return cy !== (globalThis as unknown as { filteredCy?: unknown }).filteredCy ? cy?.nodes().length : -1
          }),
        )
        .toBe(2)
      const at = await canvas.evaluate((el) => {
        const cy = (el as unknown as { _cyreg: { cy: { nodes: () => { data: (k: string) => string; renderedPosition: () => { x: number; y: number } }[] } } })._cyreg.cy
        return cy.nodes().find((n) => n.data('label') === 'Paul')!.renderedPosition()
      })
      await canvas.click({ position: at })
      await expect(page.locator('.picked')).toBeVisible()
      await page.getByRole('button', { name: 'Full screen' }).click()
      await expect(page.getByRole('button', { name: 'Exit full screen' })).toBeVisible()
      await audit(page, 'series graph in full screen')
    })

    test('a11y: settings and a card in Russian', async ({ page }) => {
      await open(page, 'Dune')
      await addCharacter(page, 'Paul')
      await page.goto('./#/settings')
      await page.getByRole('radio', { name: 'Русский' }).check()
      await expect(page.getByRole('heading', { name: 'Настройки' })).toBeVisible()
      await audit(page, 'settings in Russian')
      await page.goto('./#/')
      await page.locator('.list').getByRole('link', { name: 'Paul' }).click()
      await expect(page.getByRole('button', { name: 'Удалить персонажа' })).toBeVisible()
      await audit(page, 'card in Russian')
    })
  })
}
