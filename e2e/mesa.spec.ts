import { expect, test as base, type Browser, type Page } from '@playwright/test'

/** Abre um aparelho novo, com identidade própria, e anota qualquer erro dele. */
const test = base.extend<{ aparelho: (quem: string, tela?: { width: number; height: number }) => Promise<Page> }>({
  aparelho: async ({ browser, baseURL }: { browser: Browser; baseURL?: string }, usar) => {
    const problemas: string[] = []
    const abertos: Page[] = []
    await usar(async (quem, tela = { width: 360, height: 740 }) => {
      const contexto = await browser.newContext({ baseURL, viewport: tela, reducedMotion: 'reduce', hasTouch: tela.width < 800, isMobile: tela.width < 800 })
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

const sobraLateral = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
const aba = (page: Page, nome: string) => page.getByRole('tab', { name: nome, exact: true }).click()
const registro = (page: Page) => page.getByRole('list', { name: 'Registro da mesa' }).filter({ visible: true })
const vida = (page: Page, nome: string) => page.getByRole('group', { name: `Vida de ${nome}` })

async function criarMesa(mestre: Page, nome = 'Quinta à noite') {
  await mestre.goto('./')
  await mestre.getByRole('link', { name: 'Criar uma mesa' }).click()
  await mestre.getByLabel('Nome da mesa').fill(nome)
  await mestre.getByRole('button', { name: 'Criar mesa' }).click()
  await expect(mestre.getByRole('heading', { name: nome })).toBeVisible()
  return (await mestre.getByLabel('Código da mesa').innerText()).trim()
}

async function sentar(page: Page, codigo: string, nome: string, heroi?: string) {
  await page.goto(`./#/mesa/${codigo}`)
  await page.getByLabel('Seu nome').fill(nome)
  await page.getByRole('button', { name: 'Sentar à mesa' }).click()
  await expect(page.getByRole('heading', { name: 'Quem você vai ser?' })).toBeVisible()
  if (!heroi) return
  await page.getByRole('button', { name: new RegExp(heroi) }).click()
  await page.getByRole('button', { name: /^Jogar com/ }).click()
  await expect(page.getByRole('heading', { name: new RegExp(heroi), level: 1 })).toBeVisible()
}

async function rolar(page: Page) {
  const janela = page.getByRole('dialog')
  await janela.getByRole('button', { name: 'Rolar', exact: true }).click()
  await expect(janela.getByRole('status')).toBeVisible()
  return Number(/(\d+)$/.exec((await janela.getByRole('status').locator('span').innerText()).trim())![1])
}

test('uma mesa com mestre e três jogadores, tudo ao vivo', async ({ aparelho }) => {
  const mestre = await aparelho('mestre', { width: 1280, height: 800 })
  const codigo = await criarMesa(mestre)
  expect(codigo).toMatch(/^[A-Z]{6}$/)

  // Lia digita o código na página inicial, de qualquer jeito.
  const lia = await aparelho('lia')
  await lia.goto('./')
  await lia.getByLabel('Código da mesa').fill(`${codigo.slice(0, 3).toLowerCase()}-${codigo.slice(3)}`)
  await lia.getByRole('button', { name: 'Entrar' }).click()
  await expect(lia.getByRole('heading', { name: 'Quinta à noite' })).toBeVisible()
  await sentar(lia, codigo, 'Lia', 'Bento')
  const rui = await aparelho('rui')
  await sentar(rui, codigo, 'Rui')
  await expect(rui.getByRole('button', { name: /Bento/ })).toBeDisabled()
  await expect(rui.getByText('Já é de Lia')).toBeVisible()
  await rui.getByRole('button', { name: /Nina/ }).click()
  await rui.getByRole('button', { name: 'Jogar com Nina' }).click()
  const duda = await aparelho('duda')
  await sentar(duda, codigo, 'Duda', 'Íris')
  for (const nome of ['Bento Ferraz', 'Nina Pé-Leve', 'Íris Luarana']) await expect(mestre.getByText(nome, { exact: true })).toBeVisible()

  // Uma rolagem aparece para todos, com a conta.
  await lia.getByRole('button', { name: /Atletismo/ }).click()
  const total = await rolar(lia)
  await lia.getByRole('button', { name: 'Pronto' }).click()
  await expect(registro(mestre).getByRole('listitem').first()).toContainText('Bento Ferraz Atletismo')
  await expect(registro(mestre).getByRole('listitem').first().locator('output')).toHaveText(String(total))
  await aba(rui, 'Mesa')
  await expect(registro(rui).getByRole('listitem').first()).toContainText('Atletismo')

  // Ataque e, em seguida, dano.
  await aba(lia, 'Ações')
  await lia.getByRole('button', { name: /^Espada longa/ }).click()
  const acerto = await rolar(lia)
  const dano = lia.getByRole('button', { name: /^Acertou/ })
  if (acerto === 6) await expect(dano).toBeHidden() // tirou 1: errou, não há dano a rolar
  else {
    await dano.click()
    await rolar(lia)
    await expect(registro(mestre).getByRole('listitem').first()).toContainText('causa dano com Espada longa')
  }
  await lia.getByRole('button', { name: 'Pronto' }).click()

  // Dois toques seguidos contam os dois; o mestre também mexe na vida.
  await vida(lia, 'Bento Ferraz').getByRole('button', { name: 'Perder 1 de vida' }).dblclick()
  await expect(vida(mestre, 'Bento Ferraz').getByRole('meter')).toHaveText('10 de 12')
  await vida(mestre, 'Bento Ferraz').getByRole('button', { name: 'Perder 5 de vida' }).click()
  await expect(vida(lia, 'Bento Ferraz').getByRole('meter')).toHaveText('5 de 12')
  for (let i = 0; i < 2; i++) await vida(lia, 'Bento Ferraz').getByRole('button', { name: 'Perder 5 de vida' }).click({ force: true })
  await expect(lia.getByText('Você caiu!')).toBeVisible()
  await expect(vida(mestre, 'Bento Ferraz').getByRole('meter')).toHaveText('0 de 12')

  // O mestre rola escondido: ninguém vê.
  await aba(mestre, 'Dados')
  await mestre.getByRole('button', { name: 'Rolar 1d20' }).click()
  await mestre.getByLabel('Rolar escondido').check()
  await rolar(mestre)
  await mestre.getByRole('button', { name: 'Pronto' }).click()

  // Todos recarregam a página e continuam no mesmo lugar.
  await Promise.all([mestre.reload(), lia.reload()])
  await expect(vida(lia, 'Bento Ferraz').getByRole('meter')).toHaveText('0 de 12')
  await expect(registro(mestre)).not.toContainText('Dado de 20')

  // O grupo dorme e acorda inteiro.
  await mestre.getByRole('button', { name: 'Dormir' }).click()
  await mestre.getByRole('dialog').getByRole('button', { name: 'Dormir' }).click()
  await expect(vida(lia, 'Bento Ferraz').getByRole('meter')).toHaveText('12 de 12')
  await expect(registro(mestre).getByRole('listitem').first()).toContainText('O grupo dormiu')

  await mestre.getByRole('button', { name: 'Subir de nível' }).click()
  await mestre.getByRole('dialog').getByRole('button', { name: 'Subir de nível' }).click()
  await expect(vida(lia, 'Bento Ferraz').getByRole('meter')).toHaveText('20 de 20')
  await expect(duda.getByText('Maga elfa, nível 2')).toBeVisible()
  for (const p of [lia, rui, duda, mestre]) expect(await sobraLateral(p)).toBe(0)
})

test('magias, habilidades e poções gastam e aparecem na mesa', async ({ aparelho }) => {
  const mestre = await aparelho('mestre', { width: 1280, height: 800 })
  const codigo = await criarMesa(mestre)
  const duda = await aparelho('duda')
  await sentar(duda, codigo, 'Duda', 'Íris')
  await aba(duda, 'Magias')
  const espacos = duda.getByRole('img', { name: /Espaços de 1º círculo/ })
  await expect(espacos).toHaveAccessibleName('Espaços de 1º círculo: 2 de 2')
  await duda.getByRole('button', { name: 'Lançar Mísseis mágicos' }).click()
  const dano = await rolar(duda)
  expect(dano).toBeGreaterThanOrEqual(6)
  expect(dano).toBeLessThanOrEqual(15)
  await duda.getByRole('button', { name: 'Pronto' }).click()
  await expect(espacos).toHaveAccessibleName('Espaços de 1º círculo: 1 de 2')
  await expect(registro(mestre)).toContainText('Íris Luarana lança Mísseis mágicos')
  await duda.getByRole('button', { name: 'Lançar Sono' }).click()
  await expect(duda.getByRole('button', { name: 'Lançar Armadura arcana' })).toBeDisabled()
  await expect(duda.getByRole('button', { name: 'Lançar Raio de fogo' })).toBeEnabled()

  await vida(duda, 'Íris Luarana').getByRole('button', { name: 'Perder 5 de vida' }).click()
  await expect(vida(mestre, 'Íris Luarana').getByRole('meter')).toHaveText('3 de 8')
  await duda.getByRole('button', { name: 'Usar poção de cura' }).click()
  await rolar(duda)
  await duda.getByRole('button', { name: 'Pronto' }).click()
  await expect(duda.getByRole('button', { name: 'Usar poção de cura' })).toBeDisabled()
  const depois = Number(/^\d+/.exec(await vida(duda, 'Íris Luarana').getByRole('meter').innerText())![0])
  expect(depois).toBeGreaterThan(3)
  expect(depois).toBeLessThanOrEqual(8)
})

test('monta o próprio herói em três escolhas', async ({ aparelho }) => {
  const mestre = await aparelho('mestre', { width: 1280, height: 800 })
  const codigo = await criarMesa(mestre)
  const zeca = await aparelho('zeca')
  await sentar(zeca, codigo, 'Zeca')
  await zeca.getByRole('button', { name: 'Montar o meu herói' }).click()
  await zeca.getByRole('radio', { name: /^Clérigo/ }).check()
  await zeca.getByRole('radio', { name: /^Anão/ }).check()
  await zeca.getByLabel('Pele').selectOption('Negra')
  await zeca.getByLabel('Com barba').check()
  await expect(zeca.getByRole('button', { name: 'Entrar na aventura' })).toBeDisabled()
  await zeca.getByLabel('Nome do herói').fill('Brás Pedra-Fria')
  expect(await sobraLateral(zeca)).toBe(0)
  await zeca.getByRole('button', { name: 'Entrar na aventura' }).click()
  await expect(zeca.getByText('Clérigo anão, nível 1')).toBeVisible()
  await expect(vida(mestre, 'Brás Pedra-Fria').getByRole('meter')).toHaveText('11 de 11')
})

test('trocar de celular: o mestre entrega o herói, e a chave devolve a mesa', async ({ aparelho }) => {
  const mestre = await aparelho('mestre')
  const codigo = await criarMesa(mestre)
  const lia = await aparelho('lia')
  await sentar(lia, codigo, 'Lia', 'Dora')

  const novo = await aparelho('lia no celular novo')
  await sentar(novo, codigo, 'Lia nova')
  await aba(mestre, 'Mesa')
  await mestre.getByLabel('Jogador de Dora Pedrabrava').selectOption({ label: 'Lia nova' })
  await expect(novo.getByRole('heading', { name: 'Dora Pedrabrava' })).toBeVisible()
  await expect(lia.getByRole('heading', { name: 'Quem você vai ser?' })).toBeVisible()

  const chave = (await mestre.getByLabel('Chave do mestre').innerText()).trim()
  expect(chave).toMatch(/^[A-Z]{4}-[A-Z]{4}-[A-Z]{4}$/)
  const outro = await aparelho('mestre no computador', { width: 1280, height: 800 })
  await outro.goto(`./#/mesa/${codigo}`)
  await outro.getByRole('button', { name: 'Sou o mestre desta mesa' }).click()
  await outro.getByLabel('Chave do mestre').fill('abc')
  await outro.getByRole('button', { name: 'Voltar como mestre' }).click()
  await expect(outro.getByRole('alert')).toHaveText('A chave tem 12 letras, em 3 grupos de 4.')
  await outro.getByLabel('Chave do mestre').fill(chave.toLowerCase())
  await outro.getByRole('button', { name: 'Voltar como mestre' }).click()
  await expect(vida(outro, 'Dora Pedrabrava')).toBeVisible()
})

test('sem sinal, o toque fica guardado e chega à mesa quando a pessoa volta', async ({ aparelho }) => {
  const mestre = await aparelho('mestre', { width: 1280, height: 800 })
  const codigo = await criarMesa(mestre)
  const lia = await aparelho('lia')
  await sentar(lia, codigo, 'Lia', 'Bento')
  await lia.context().setOffline(true)
  await vida(lia, 'Bento Ferraz').getByRole('button', { name: 'Perder 5 de vida' }).click()
  await expect(vida(lia, 'Bento Ferraz').getByRole('meter')).toHaveText('7 de 12')
  await lia.waitForTimeout(150) // o tempo de tirar o dedo da tela
  await lia.goto('about:blank') // fechou sem ter enviado nada
  await expect(vida(mestre, 'Bento Ferraz').getByRole('meter')).toHaveText('12 de 12')

  await lia.context().setOffline(false)
  await lia.goto(`./#/mesa/${codigo}`)
  await expect(vida(lia, 'Bento Ferraz').getByRole('meter')).toHaveText('7 de 12')
  await expect(vida(mestre, 'Bento Ferraz').getByRole('meter')).toHaveText('7 de 12')
})

test('remover, trancar e código errado explicam o que houve', async ({ aparelho }) => {
  const mestre = await aparelho('mestre')
  const codigo = await criarMesa(mestre)
  const rui = await aparelho('rui')
  await sentar(rui, codigo, 'Rui', 'Cael')
  await aba(mestre, 'Mesa')
  await mestre.getByRole('button', { name: 'Remover Rui' }).click()
  await expect(rui.getByText('O mestre tirou você desta mesa')).toBeVisible()
  await mestre.getByRole('button', { name: 'Deixar voltar Rui' }).click()
  await expect(rui.getByRole('heading', { name: 'Cael Sombraverde' })).toBeVisible()

  await mestre.getByRole('button', { name: /^Trancar/ }).click()
  const tarde = await aparelho('atrasado')
  await tarde.goto(`./#/mesa/${codigo}`)
  await expect(tarde.getByText('A mesa está trancada')).toBeVisible()
  await mestre.getByRole('button', { name: 'Destrancar a mesa' }).click()
  await expect(tarde.getByLabel('Seu nome')).toBeVisible() // abriu sem recarregar

  await tarde.goto('./#/mesa/ZZZZZZ')
  await expect(tarde.getByRole('heading', { name: 'Não achei essa mesa' })).toBeVisible()
  await tarde.goto('./')
  await tarde.getByLabel('Código da mesa').fill('12')
  await tarde.getByRole('button', { name: 'Entrar' }).click()
  await expect(tarde.getByRole('alert')).toHaveText('O código tem 6 letras. Confira com o mestre.')
})
