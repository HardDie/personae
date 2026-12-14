import type { Page } from '@playwright/test'
import { addCharacter, backToList, expect, open, test } from './helpers.ts'

const modeButton = (page: Page) => page.getByRole('button', { name: 'Reading mode' })
const find = (page: Page) => page.getByRole('searchbox', { name: 'Find or add a character' })

test('reading mode: the book, Recent, find and the character list; a reload turns it off', async ({ page }) => {
  await open(page, 'Dune')
  await addCharacter(page, 'Paul')
  await backToList(page)
  await addCharacter(page, 'Jessica')
  await backToList(page)
  await expect(page.locator('.list .name')).toHaveText(['Jessica', 'Paul'])
  await expect(modeButton(page)).toHaveAttribute('aria-pressed', 'false')

  await modeButton(page).click()
  await expect(modeButton(page)).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.reading')).toContainText('Dune')
  await expect(page.getByRole('combobox', { name: 'Sort' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^Filter/ })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Add many' })).toHaveCount(0)
  await expect(page.locator('.list .name')).toHaveText(['Jessica', 'Paul'])
  // The book stays: its title shows, but it is no way to the Library; Settings hides too.
  await expect(page.getByRole('heading', { name: 'Dune' })).toBeVisible()
  await expect(page.getByRole('link', { name: /Reading now/ })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Settings' })).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Recently viewed' }).getByRole('link')).toHaveText(['Jessica', 'Paul'])

  // Find still finds, and adds.
  await find(page).fill('pau')
  await expect(page.locator('.list .name')).toHaveText(['Paul'])
  await find(page).fill('Stilgar')
  await page.getByRole('button', { name: 'Add “Stilgar”' }).click()
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Stilgar')
  await backToList(page)
  await expect(page.locator('.list .name')).toHaveText(['Jessica', 'Paul', 'Stilgar'])

  // Kept while the app runs; a fresh start begins with it off.
  await page.reload()
  await expect(modeButton(page)).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByRole('link', { name: /Reading now/ })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Settings' })).toBeVisible()
  await expect(page.locator('.list .name')).toHaveText(['Jessica', 'Paul', 'Stilgar'])
  await expect(page.getByRole('link', { name: 'Add many' })).toBeVisible()
})

test('reading mode: only People and Notes tabs; new entries are characters', async ({ page }) => {
  await open(page, 'Dune')
  await page.getByRole('searchbox', { name: 'Find or add a character' }).fill('Arrakis')
  await page.getByRole('button', { name: 'Add “Arrakis”' }).click()
  await page.getByRole('button', { name: 'Kind: character' }).click()
  await page.getByRole('radio', { name: 'place' }).click()
  await page.getByRole('link', { name: '‹ All places' }).click()
  await page.getByRole('tab', { name: 'Places' }).click()
  await expect(page.getByRole('searchbox', { name: 'Find or add a place' })).toBeVisible()

  await modeButton(page).click()
  await expect(page.getByRole('tab')).toHaveText(['People', 'Notes'])
  await expect(page.getByRole('tab', { name: 'People' })).toHaveAttribute('aria-selected', 'true')
  // The list shows characters only; a place is found by search.
  await expect(page.locator('.list li')).toHaveCount(0)
  await expect(find(page)).toBeVisible()
  await find(page).fill('arrak')
  await expect(page.locator('.list li')).toHaveText([/Arrakis\s*place/])
})

/** Replaces the browser's wake lock with one that counts what happens. */
async function fakeWakeLock(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = globalThis as unknown as { wakeLog: string[]; navigator: object }
    w.wakeLog = []
    Object.defineProperty(w.navigator, 'wakeLock', {
      value: {
        request: async (type: string) => {
          w.wakeLog.push(`request ${type}`)
          return {
            release: async () => void w.wakeLog.push('release'),
            addEventListener: () => {},
          }
        },
      },
    })
  })
}

const wakeLog = (page: Page) => page.evaluate(() => (globalThis as unknown as { wakeLog: string[] }).wakeLog)

test('keep screen awake: off by default; on holds a lock only in reading mode', async ({ page }) => {
  await fakeWakeLock(page)
  await open(page, 'Dune')
  await page.getByRole('link', { name: 'Settings' }).click()
  const box = page.getByRole('checkbox', { name: 'Keep screen awake' })
  await expect(box).not.toBeChecked()

  // Checked, but outside reading mode: the screen sleeps as usual.
  await box.check()
  await page.goto('./#/')
  await expect(modeButton(page)).toHaveAttribute('aria-pressed', 'false')
  expect(await wakeLog(page)).toEqual([])

  await modeButton(page).click()
  await expect.poll(() => wakeLog(page)).toEqual(['request screen'])
  await modeButton(page).click()
  await expect.poll(() => wakeLog(page)).toEqual(['request screen', 'release'])

  // The choice is kept; a reload starts outside reading mode, so no lock yet.
  await page.reload()
  await expect(modeButton(page)).toHaveAttribute('aria-pressed', 'false')
  expect(await wakeLog(page)).toEqual([])
  await modeButton(page).click()
  await expect.poll(() => wakeLog(page)).toEqual(['request screen'])
  await modeButton(page).click()

  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByRole('checkbox', { name: 'Keep screen awake' })).toBeChecked()
  await page.getByRole('checkbox', { name: 'Keep screen awake' }).uncheck()
  await page.goto('./#/')
  await modeButton(page).click()
  await expect(modeButton(page)).toHaveAttribute('aria-pressed', 'true')
  expect(await wakeLog(page)).toEqual(['request screen', 'release'])
})

test('keep screen awake: hidden where the browser lacks it', async ({ page }) => {
  await page.addInitScript(() => {
    delete (globalThis as unknown as { Navigator: { prototype: { wakeLock?: unknown } } }).Navigator.prototype.wakeLock
  })
  await open(page)
  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByRole('heading', { name: 'Theme' })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Keep screen awake' })).toHaveCount(0)
})

test('leaving fullscreen keeps the screen lock and reading mode', async ({ page }) => {
  await fakeWakeLock(page)
  await open(page)
  await page.getByRole('link', { name: 'Settings' }).click()
  await page.getByRole('checkbox', { name: 'Keep screen awake' }).check()
  await page.goto('./#/')
  await modeButton(page).click()
  await expect.poll(() => wakeLog(page)).toEqual(['request screen'])
  await expect.poll(() => page.evaluate('!!document.fullscreenElement')).toBe(true)
  await page.evaluate('document.exitFullscreen()')
  await expect(page.getByRole('button', { name: 'Full screen' })).toBeVisible()
  await expect(modeButton(page)).toHaveAttribute('aria-pressed', 'true')
  expect(await wakeLog(page)).toEqual(['request screen'])
})

const iphone = (os: string) => `Mozilla/5.0 (iPhone; CPU iPhone OS ${os} like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148`
const oldIosHint = /Before iOS 18\.4/

/** Makes the page look like an app installed to the iPhone Home Screen. */
async function installedOnIphone(page: Page): Promise<void> {
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
}

test.describe('keep screen awake on iOS 17.5', () => {
  test.use({ userAgent: iphone('17_5_1') })

  test('the installed app shows a hint', async ({ page }) => {
    await fakeWakeLock(page)
    await installedOnIphone(page)
    // Installed: no install banner to dismiss.
    await page.goto('./#/settings')
    await expect(page.getByRole('checkbox', { name: 'Keep screen awake' })).toBeVisible()
    await expect(page.getByText(oldIosHint)).toBeVisible()
  })

  test('a Safari tab shows no hint', async ({ page }) => {
    await fakeWakeLock(page)
    await open(page, null)
    await page.getByRole('link', { name: 'Settings' }).click()
    await expect(page.getByRole('checkbox', { name: 'Keep screen awake' })).toBeVisible()
    await expect(page.getByText(oldIosHint)).toHaveCount(0)
  })
})

test.describe('keep screen awake on iOS 18.4', () => {
  test.use({ userAgent: iphone('18_4') })

  test('the installed app shows no hint', async ({ page }) => {
    await fakeWakeLock(page)
    await installedOnIphone(page)
    // Installed: no install banner to dismiss.
    await page.goto('./#/settings')
    await expect(page.getByRole('checkbox', { name: 'Keep screen awake' })).toBeVisible()
    await expect(page.getByText(oldIosHint)).toHaveCount(0)
  })
})
