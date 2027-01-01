import { expect, test as base, type Browser, type Page } from '@playwright/test'

export { expect, type Page }

/** Deixa o guia já feito neste aparelho, para ir direto à mesa. */
const jaSabeJogar = () => {
  if (location.protocol === 'about:') return // página em branco não tem armazenamento
  localStorage.setItem('guilda-guia', JSON.stringify({ licao: null, treinadas: [], pronto: true }))
}

/** Os próximos dados, em ordem: só para quando o resultado importa. Acabou a lista, repete o último. */
export const combinarDados = (page: Page, valores: number[]) =>
  page.evaluate((v) => {
    crypto.getRandomValues = ((caixa: Uint32Array) => {
      caixa[0] = (v.length > 1 ? v.shift()! : v[0]!) - 1
      return caixa
    }) as typeof crypto.getRandomValues
  }, valores)

/** Abre um aparelho novo, com identidade própria, e anota qualquer erro dele. */
export const test = base.extend<{ aparelho: (quem: string, tela?: { width: number; height: number }, novato?: boolean) => Promise<Page> }>({
  aparelho: async ({ browser, baseURL }: { browser: Browser; baseURL?: string }, usar) => {
    const problemas: string[] = []
    const abertos: Page[] = []
    await usar(async (quem, tela = { width: 360, height: 740 }, novato = false) => {
      const contexto = await browser.newContext({ baseURL, viewport: tela, reducedMotion: 'reduce', hasTouch: tela.width < 800, isMobile: tela.width < 800 })
      if (!novato) await contexto.addInitScript(jaSabeJogar)
      const page = await contexto.newPage()
      page.on('pageerror', (e) => problemas.push(`${quem}: ${e.message}`))
      // Ficar sem sinal faz o navegador reclamar. Isso é esperado, o resto não.
      page.on('console', (m) => m.type() === 'error' && !m.text().includes('ERR_INTERNET_DISCONNECTED') && problemas.push(`${quem}: ${m.text()}`))
      abertos.push(page)
      return page
    })
    for (const p of abertos) await p.context().close()
    expect(problemas).toEqual([])
  },
})

export const sobraLateral = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
export const aba = (page: Page, nome: string) => page.getByRole('tab', { name: nome, exact: true }).click()
export const registro = (page: Page) => page.getByRole('list', { name: 'Registro da mesa' }).filter({ visible: true })
export const vida = (page: Page, nome: string) => page.getByRole('group', { name: `Vida de ${nome}` })

export async function criarMesa(mestre: Page, nome = 'Quinta à noite') {
  await mestre.goto('./')
  await mestre.getByRole('link', { name: 'Criar uma mesa' }).click()
  await mestre.getByLabel('Nome da mesa').fill(nome)
  await mestre.getByRole('button', { name: 'Criar mesa' }).click()
  await expect(mestre.getByRole('heading', { name: nome })).toBeVisible()
  return (await mestre.getByLabel('Código da mesa').innerText()).trim()
}

export async function sentar(page: Page, codigo: string, nome: string, heroi?: string) {
  await page.goto(`./#/mesa/${codigo}`)
  await page.getByLabel('Seu nome').fill(nome)
  await page.getByRole('button', { name: 'Sentar à mesa' }).click()
  await expect(page.getByRole('heading', { name: 'Quem você vai ser?' })).toBeVisible()
  if (!heroi) return
  await page.getByRole('button', { name: new RegExp(heroi) }).click()
  await page.getByRole('button', { name: /^Jogar com/ }).click()
  await expect(page.getByRole('heading', { name: new RegExp(heroi), level: 1 })).toBeVisible()
}

export async function rolar(page: Page) {
  const janela = page.getByRole('dialog')
  await janela.getByRole('button', { name: 'Rolar', exact: true }).click()
  await expect(janela.getByRole('status')).toBeVisible()
  return Number(/(\d+)$/.exec((await janela.getByRole('status').locator('span').innerText()).trim())![1])
}
