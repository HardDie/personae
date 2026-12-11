import { expect, open, test } from './helpers.ts'
import type { Page } from '@playwright/test'

const theme = (page: Page) => page.locator('html')
const barColor = (page: Page) => page.locator('meta[name="theme-color"]')

async function pickTheme(page: Page, label: 'System' | 'Light' | 'Night'): Promise<void> {
  await page.getByRole('radiogroup', { name: 'Theme' }).getByRole('radio', { name: label }).check()
}

test.describe('on a phone set to dark', () => {
  test.use({ colorScheme: 'dark' })

  test('theme: follows the phone until Light is picked, which survives a reload', async ({ page }) => {
    await open(page)
    await expect(theme(page)).toHaveAttribute('data-theme', 'night')
    await expect(barColor(page)).toHaveAttribute('content', '#1e1a16')

    await page.getByRole('link', { name: 'Settings' }).click()
    await expect(page.getByRole('radiogroup', { name: 'Theme' }).getByRole('radio', { name: 'System' })).toBeChecked()
    await pickTheme(page, 'Light')
    await expect(theme(page)).toHaveAttribute('data-theme', 'light')
    await expect(barColor(page)).toHaveAttribute('content', '#7a2e2e')
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(244, 236, 216)')

    await page.reload()
    await expect(theme(page)).toHaveAttribute('data-theme', 'light')
    await expect(page.getByRole('radio', { name: 'Light' })).toBeChecked()

    await pickTheme(page, 'System')
    await expect(theme(page)).toHaveAttribute('data-theme', 'night')
    await page.reload()
    await expect(theme(page)).toHaveAttribute('data-theme', 'night')
  })
})

test('theme: Night on a light phone; set before the first paint', async ({ page }) => {
  await open(page)
  await page.getByRole('link', { name: 'Settings' }).click()
  await pickTheme(page, 'Night')
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(30, 26, 22)')

  // The inline script sets the theme before any app code runs.
  await page.route('**/assets/*.js', (route) => route.abort())
  await page.reload()
  await expect(theme(page)).toHaveAttribute('data-theme', 'night')
  await expect(barColor(page)).toHaveAttribute('content', '#1e1a16')
})

test('font: Literata is self-hosted and used', async ({ page }) => {
  const external: string[] = []
  page.on('request', (r) => { if (!r.url().startsWith('http://localhost')) external.push(r.url()) })
  await open(page)
  await expect(page.locator('body')).toHaveCSS('font-family', /^Literata/)
  // Upright and italic, Latin and Cyrillic: every bundled file loads.
  // e2e code is type-checked without the DOM library.
  type Fonts = { load(font: string, text: string): Promise<{ status: string }[]> }
  const loaded = await page.evaluate(() => {
    const fonts = (globalThis as unknown as { document: { fonts: Fonts } }).document.fonts
    return Promise.all(
      ['16px Literata', 'italic 16px Literata'].flatMap((font) =>
        ['Arya', 'Арья'].map(async (text) => (await fonts.load(font, text)).map((f) => f.status)),
      ),
    )
  })
  expect(loaded).toEqual([['loaded'], ['loaded'], ['loaded'], ['loaded']])
  expect(external).toEqual([])
})
