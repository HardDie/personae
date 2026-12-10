import { test as base, expect, type Page } from '@playwright/test'

/** `test` that fails on any uncaught page error and accepts confirm() dialogs. */
export const test = base.extend<{ guard: void }>({
  guard: [
    async ({ context }, use) => {
      const errors: string[] = []
      context.on('page', (page) => {
        page.on('pageerror', (e) => errors.push(e.message))
        page.on('dialog', (d) => d.accept())
      })
      await use()
      expect(errors).toEqual([])
    },
    { auto: true },
  ],
})

export { expect }

/** Opens the app with a fresh profile and hides the install banner. */
export async function open(page: Page): Promise<void> {
  await page.goto('./')
  await page.getByRole('button', { name: 'Later' }).click()
}

export async function addCharacter(page: Page, name: string): Promise<void> {
  await page.getByRole('searchbox', { name: 'Find or add a character' }).fill(name)
  await page.getByRole('button', { name: `Add “${name}”` }).click()
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue(name)
}

export async function backToList(page: Page): Promise<void> {
  await page.getByRole('link', { name: '‹ All characters' }).click()
}
