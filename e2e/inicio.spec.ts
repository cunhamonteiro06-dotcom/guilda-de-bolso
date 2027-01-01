import { expect, test, type Page } from '@playwright/test'

let problemas: string[]

test.beforeEach(({ page }) => {
  problemas = []
  page.on('console', (m) => m.type() === 'error' && problemas.push(m.text()))
  page.on('pageerror', (e) => problemas.push(e.message))
  page.on('response', (r) => r.status() >= 400 && problemas.push(`${r.status()} ${r.url()}`))
})

test.afterEach(() => expect(problemas).toEqual([]))

const sobraLateral = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

const desenho = (page: Page) => page.locator('canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL())

test('a página inicial abre em uma subpasta e cabe na tela', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { name: 'Guilda de Bolso' })).toBeVisible()
  await expect(page.getByRole('img', { name: /torre do sino/ })).toBeVisible()
  expect(await sobraLateral(page)).toBe(0)
})

test('Sobre mostra o crédito das regras e volta ao início', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('link', { name: 'Sobre o jogo' }).click()
  await expect(page.getByText('System Reference Document 5.2.1')).toBeVisible()
  await expect(page.getByText('Creative Commons Attribution 4.0')).toBeVisible()
  expect(await sobraLateral(page)).toBe(0)
  await page.getByRole('link', { name: 'Voltar ao início' }).click()
  await expect(page.getByRole('heading', { name: 'Guilda de Bolso' })).toBeVisible()
})

test('link desconhecido abre o início', async ({ page }) => {
  await page.goto('./#/xyz')
  await expect(page.getByRole('heading', { name: 'Guilda de Bolso' })).toBeVisible()
})

test('a paisagem se move, e fica parada para quem pede menos movimento', async ({ page }) => {
  await page.goto('./')
  const antes = await desenho(page)
  await expect.poll(() => desenho(page)).not.toBe(antes)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  const parada = await desenho(page)
  await page.waitForTimeout(700)
  expect(await desenho(page)).toBe(parada)
})
