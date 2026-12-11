import type { Page } from '@playwright/test'
import { addCharacter, backToList, expect, open, test } from './helpers.ts'

const html = (page: Page) => page.locator('html')
const languages = (page: Page) => page.getByRole('radiogroup', { name: /^(Language|Язык)$/ })

async function pickLanguage(page: Page, label: 'System' | 'English' | 'Русский' | 'Система'): Promise<void> {
  await languages(page).getByRole('radio', { name: label }).check()
}

test('language: Русский in Settings; screens, plurals and a reload; back to English', async ({ page }) => {
  await open(page)
  await addCharacter(page, 'Arya')
  await backToList(page)
  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(languages(page).getByRole('radio', { name: 'System' })).toBeChecked()

  await pickLanguage(page, 'Русский')
  await expect(page.getByRole('heading', { name: 'Настройки' })).toBeVisible()
  await expect(html(page)).toHaveAttribute('lang', 'ru')

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Настройки' })).toBeVisible()
  await expect(languages(page).getByRole('radio', { name: 'Русский' })).toBeChecked()

  await page.getByRole('link', { name: '‹ Все персонажи' }).click()
  await expect(page.locator('.reading')).toContainText('Сейчас читаю')
  await expect(page.getByRole('searchbox', { name: 'Найти или добавить персонажа' })).toBeVisible()

  await page.locator('.list').getByRole('link', { name: 'Arya' }).click()
  await expect(page.getByRole('textbox', { name: 'Имя' })).toHaveValue('Arya')
  await expect(page.getByRole('button', { name: 'Удалить персонажа' })).toBeVisible()
  await page.getByRole('link', { name: 'Связь' }).click()
  await expect(page.getByRole('button', { name: /^Родитель ?мать \/ отец$/ })).toBeVisible()

  // Plurals: 2 → "персонажа", 5 → "персонажей".
  await page.goto('./#/bulk')
  await expect(page.getByRole('heading', { name: 'Список персонажей' })).toBeVisible()
  await page.getByRole('textbox', { name: 'Имена, по одному в строке' }).fill('Bran\nSansa')
  await page.getByRole('button', { name: 'Добавить 2 персонажа' }).click()
  await expect(page.getByRole('status')).toHaveText('Добавлено: 2 персонажа')
  await page.goto('./#/bulk')
  await page.getByRole('textbox', { name: 'Имена, по одному в строке' }).fill('A\nB\nC\nD\nE')
  await expect(page.getByRole('button', { name: 'Добавить 5 персонажей' })).toBeVisible()

  await page.goto('./#/library')
  await expect(page.getByRole('heading', { name: 'Библиотека' })).toBeVisible()
  await page.goto('./#/trash')
  await expect(page.getByRole('heading', { name: 'Корзина' })).toBeVisible()

  await page.goto('./#/settings')
  await pickLanguage(page, 'English')
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
  await expect(html(page)).toHaveAttribute('lang', 'en')
  await page.reload()
  await expect(languages(page).getByRole('radio', { name: 'English' })).toBeChecked()
})

test.describe('in a Russian browser', () => {
  test.use({ locale: 'ru-RU' })

  test('language: starts in Russian; English is kept on this device', async ({ page }) => {
    await page.goto('./')
    await page.getByRole('button', { name: 'Позже' }).click()
    await expect(page.getByRole('heading', { name: 'Добро пожаловать' })).toBeVisible()
    await expect(html(page)).toHaveAttribute('lang', 'ru')

    await page.getByRole('link', { name: 'Настройки' }).click()
    await expect(languages(page).getByRole('radio', { name: 'Система' })).toBeChecked()
    await pickLanguage(page, 'English')
    await page.goto('./#/')
    await expect(page.getByRole('heading', { name: 'Welcome' })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Welcome' })).toBeVisible()

    await page.goto('./#/settings')
    await pickLanguage(page, 'System')
    await expect(page.getByRole('heading', { name: 'Настройки' })).toBeVisible()
  })

  test('language: <html lang> is set before the first paint', async ({ page }) => {
    await page.route('**/assets/*.js', (route) => route.abort())
    await page.goto('./')
    await expect(html(page)).toHaveAttribute('lang', 'ru')
  })
})
