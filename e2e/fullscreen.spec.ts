import type { Page } from '@playwright/test'
import { addCharacter, backToList, expect, open, test } from './helpers.ts'

const modeButton = (page: Page) => page.getByRole('button', { name: 'Reading mode' })
const fullButton = (page: Page) => page.getByRole('button', { name: 'Full screen' })
const inFullscreen = (page: Page) => expect.poll(() => page.evaluate('!!document.fullscreenElement'))

test('reading mode enters fullscreen; the button brings it back after an exit', async ({ page }) => {
  await open(page, 'Dune')
  await modeButton(page).click()
  await inFullscreen(page).toBe(true)
  await expect(fullButton(page)).toHaveCount(0)

  // Moving between screens keeps fullscreen.
  await addCharacter(page, 'Paul')
  await inFullscreen(page).toBe(true)
  await backToList(page)

  // A system exit (swipe, Back, Esc) keeps reading mode and offers the button.
  await page.evaluate('document.exitFullscreen()')
  await inFullscreen(page).toBe(false)
  await expect(modeButton(page)).toHaveAttribute('aria-pressed', 'true')
  await expect(fullButton(page)).toBeVisible()
  await fullButton(page).click()
  await inFullscreen(page).toBe(true)
  await expect(fullButton(page)).toHaveCount(0)

  // Turning reading mode off leaves fullscreen.
  await modeButton(page).click()
  await expect(modeButton(page)).toHaveAttribute('aria-pressed', 'false')
  await inFullscreen(page).toBe(false)
  await expect(fullButton(page)).toHaveCount(0)
})

test('after a reload in reading mode the fullscreen button waits for a tap', async ({ page }) => {
  await open(page, 'Dune')
  await modeButton(page).click()
  await inFullscreen(page).toBe(true)
  await page.reload()
  await expect(modeButton(page)).toHaveAttribute('aria-pressed', 'true')
  await inFullscreen(page).toBe(false)
  await fullButton(page).click()
  await inFullscreen(page).toBe(true)
})

test('without the Fullscreen API nothing new shows', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Object.getPrototypeOf((globalThis as unknown as { document: object }).document), 'fullscreenEnabled', { get: () => false })
  })
  await open(page, 'Dune')
  await modeButton(page).click()
  await expect(modeButton(page)).toHaveAttribute('aria-pressed', 'true')
  await inFullscreen(page).toBe(false)
  await expect(fullButton(page)).toHaveCount(0)
  await page.reload()
  await expect(modeButton(page)).toHaveAttribute('aria-pressed', 'true')
  await expect(fullButton(page)).toHaveCount(0)
})
