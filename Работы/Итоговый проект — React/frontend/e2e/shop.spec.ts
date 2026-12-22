import { expect, test } from '@playwright/test'
import { loginAs } from './helpers.ts'

test('гость собирает корзину, входит и оформляет заказ', async ({ page }) => {
  await page.goto('/?category=family&in_stock=true')
  const card = page.locator('.card').first()
  const name = await card.locator('h2').innerText()
  await card.getByRole('button', { name: 'В корзину' }).click()
  await expect(page.getByRole('link', { name: /Корзина: 1 шт\./ })).toBeVisible()

  await page.getByRole('link', { name: /Корзина/ }).click()
  await page.getByRole('link', { name: 'Оформить заказ' }).click()
  await expect(page).toHaveURL(/\/login\?next=%2Fcheckout/)

  await page.getByLabel('Имя пользователя').fill('buyer')
  await page.getByLabel('Пароль').fill('buyer12345')
  await page.getByRole('button', { name: 'Войти' }).click()
  await expect(page).toHaveURL('/checkout')

  await page.getByLabel('Получатель').fill('Анна Смирнова')
  await page.getByLabel('Телефон').fill('+7 913 123-45-67')
  await page.getByRole('button', { name: 'Подтвердить заказ' }).click()

  await expect(page.getByText('Заказ оформлен. Спасибо!')).toBeVisible()
  await expect(page.getByRole('cell', { name })).toBeVisible()
})

test('менеджер подтверждает новый заказ', async ({ page }) => {
  await loginAs(page, 'manager', 'manager12345', '/manager/orders?status=new')
  const row = page.locator('.table tr').first()
  const number = await row.locator('td').first().innerText()
  await row.getByRole('button', { name: 'Подтвердить' }).click()

  await page.getByLabel('Статус').selectOption('confirmed')
  await expect(page.locator('.table tr', { hasText: number })).toContainText('Подтверждён')
})

test('покупатель не попадает в раздел менеджера', async ({ page }) => {
  await loginAs(page, 'buyer', 'buyer12345')
  await page.goto('/manager/orders')
  await expect(page.getByRole('heading', { name: 'Нет доступа' })).toBeVisible()
})

test('сотрудник открывает отчёт и скачивает CSV, покупатель видит правило', async ({ page }) => {
  await loginAs(page, 'manager', 'manager12345', '/manager/sales')
  await expect(page.getByRole('heading', { name: 'Отчёт продаж' })).toBeVisible()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Скачать CSV' }).click()
  expect((await download).suggestedFilename()).toBe('sales.csv')
  await page.getByRole('button', { name: 'Выйти' }).click()

  await page.goto('/?pickup_only=true')
  const card = page.locator('.card').first()
  await expect(card.getByText('Только самовывоз')).toBeVisible()
  await card.getByRole('button', { name: 'В корзину' }).click()
  await page.getByRole('link', { name: /Корзина/ }).click()
  await expect(page.getByText('Для крупноформатной игры доступен только самовывоз.')).toBeVisible()
})

test('сотрудник создаёт и редактирует карточку с фотографией', async ({ page }) => {
  await loginAs(page, 'manager', 'manager12345', '/manager/products/new')
  const unique = String(Date.now())
  const name = `Проверочная игра ${unique}`
  await page.getByLabel('Категория').selectOption({ label: 'Семейные' })
  await page.getByLabel('Название').fill(name)
  await page.getByLabel('Артикул').fill(`TEST-${unique}`)
  await page.getByLabel('Адрес (slug)').fill(`test-${unique}`)
  await page.getByLabel('Цена').fill('1299')
  await page.getByLabel('Остаток').fill('2')
  await page.getByLabel('Фото').setInputFiles('e2e/fixtures/game.png')
  await expect(page.getByAltText('Предпросмотр товара')).toBeVisible()
  const created = page.waitForResponse(response => response.url().endsWith('/api/manager/products/') && response.request().method() === 'POST')
  await page.getByRole('button', { name: 'Сохранить' }).click()
  const response = await created
  expect(response.status()).toBe(201)
  const { id } = await response.json() as { id: number }
  await expect(page).toHaveURL('/manager/products')
  await page.goto(`/manager/products/${id}/edit`)
  await page.getByLabel('Название').fill(`${name} (изменено)`)
  await page.getByRole('button', { name: 'Сохранить' }).click()
  await expect(page).toHaveURL('/manager/products')
  await page.goto(`/products/test-${unique}`)
  await expect(page.getByRole('heading', { name: `${name} (изменено)` })).toBeVisible()
})

test('каталог и карточка доступны на экране 360 px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await page.goto('/')
  const product = page.locator('.card h2 a').first()
  await expect(product).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  await product.click()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
})
