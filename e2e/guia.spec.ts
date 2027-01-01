import { aba, combinarDados, criarMesa, expect, registro, rolar, sentar, sobraLateral, test, vida, type Page } from './apoio'

const CELULAR = { width: 360, height: 740 }
const licao = (page: Page, n: number) => expect(page.getByRole('heading', { level: 1, name: new RegExp(`^Lição ${n} de`) })).toBeFocused()
const avancar = (page: Page) => page.getByRole('button', { name: 'Avançar' })

/** Rola o dado do treino e fecha a janela. */
async function treinar(page: Page, botao: string | RegExp) {
  await page.getByRole('button', { name: botao }).click()
  await rolar(page)
  await page.getByRole('dialog').getByRole('button', { name: 'Pronto' }).click()
}

async function falar(page: Page) {
  await licao(page, 1)
  await page.getByRole('radio', { name: 'Procuro outra entrada' }).click()
  await avancar(page).click()
}

async function asOutras(page: Page) {
  await licao(page, 2)
  await treinar(page, 'Rolar Atletismo')
  await treinar(page, 'Rolar com vantagem')
  await avancar(page).click()
  await licao(page, 3)
  await page.getByRole('radio', { name: /queijo/ }).click()
  await avancar(page).click()
  await licao(page, 4)
  await treinar(page, 'Beber poção de cura')
  await avancar(page).click()
  await licao(page, 5)
  await treinar(page, 'Dar uma poção')
}

test('quem nunca jogou aprende antes de escolher o herói, e nada do treino vai para a mesa', async ({ aparelho }) => {
  const mestre = await aparelho('mestre', { width: 1280, height: 800 })
  const codigo = await criarMesa(mestre)
  const lia = await aparelho('lia', CELULAR, true)
  await lia.goto(`./#/mesa/${codigo}`)
  await lia.getByLabel('Seu nome').fill('Lia')
  await lia.getByRole('button', { name: 'Sentar à mesa' }).click()

  await licao(lia, 1)
  await expect(avancar(lia)).toBeDisabled()
  await expect(lia.getByRole('button', { name: /^Lição 2/ })).toBeDisabled()
  await aba(mestre, 'Heróis')
  await expect(mestre.getByText('Aprendendo a jogar ou escolhendo o herói: Lia.')).toBeVisible()
  await falar(lia)

  // Recarregar no meio continua na mesma lição.
  await licao(lia, 2)
  await lia.reload()
  await licao(lia, 2)
  await asOutras(lia)
  await lia.getByRole('button', { name: 'Pronto para a aventura' }).click()

  await expect(lia.getByRole('heading', { name: 'Quem você vai ser?' })).toBeVisible()
  await lia.getByRole('button', { name: /Bento/ }).click()
  await lia.getByRole('button', { name: /^Jogar com/ }).click()
  await expect(vida(lia, 'Bento Ferraz')).toBeVisible()
  await aba(lia, 'Poderes')
  await expect(lia.getByText('1 poção')).toBeVisible()
  await expect(registro(mestre)).toHaveCount(0)

  // Em outra mesa, direto ao herói.
  const outra = await aparelho('outro mestre', { width: 1280, height: 800 })
  await sentar(lia, await criarMesa(outra, 'Sexta'), 'Lia')
})

test('consulta durante o jogo: todas as lições abertas, e o aviso quando o mestre chama', async ({ aparelho }) => {
  const mestre = await aparelho('mestre', { width: 1280, height: 800 })
  const codigo = await criarMesa(mestre)
  const rui = await aparelho('rui')
  await sentar(rui, codigo, 'Rui', 'Nina')
  await aba(rui, 'Mesa')
  await rui.getByRole('button', { name: 'Como jogar' }).click()
  await rui.getByRole('button', { name: /^Lição 5/ }).click()
  await licao(rui, 5)
  await expect(rui.getByRole('button', { name: 'Pronto para a aventura' })).toHaveCount(0)
  await expect(rui.getByText('O mestre está esperando você.')).toHaveCount(0)

  await aba(mestre, 'História')
  await mestre.getByRole('button', { name: 'Abrir votação' }).click()
  await mestre.getByLabel('Pergunta').fill('Para onde vamos?')
  await mestre.getByLabel('Opção 1').fill('Mata')
  await mestre.getByLabel('Opção 2').fill('Vila')
  await mestre.getByRole('dialog').getByRole('button', { name: 'Abrir votação' }).click()
  await expect(rui.getByText('O mestre está esperando você.')).toBeVisible()
  await rui.getByRole('button', { name: 'Responder' }).click()
  await expect(rui.getByRole('heading', { name: 'Para onde vamos?' })).toBeVisible()
})

test('pelo link, sem mesa: falhar no dado também ensina', async ({ aparelho }) => {
  const page = await aparelho('ana', CELULAR, true)
  await page.goto('./')
  await page.getByRole('link', { name: 'Como jogar' }).click()
  await falar(page)
  await licao(page, 2)
  await combinarDados(page, [2, 3, 4])
  await treinar(page, 'Rolar Atletismo')
  await expect(page.getByText('Precisava de 12, então a porta nem se mexeu.')).toBeVisible()
  await expect(avancar(page)).toBeDisabled()
  await treinar(page, 'Rolar com vantagem')
  await expect(page.getByText('3 e 4, vale o maior: 4 + 5 = 9')).toBeVisible()
  await expect(page.getByText('Não foi desta vez.')).toBeVisible()
  await avancar(page).click()
  await page.getByRole('radio', { name: /escada/ }).click()
  await expect(page.getByText('seu voto decidiu: o grupo desce a escada.')).toBeVisible()
  await avancar(page).click()
  await combinarDados(page, [1])
  await treinar(page, 'Beber poção de cura')
  await expect(page.getByText('A vida subiu de 3 para 7')).toBeVisible()
  await avancar(page).click()
  await page.getByRole('button', { name: 'Estancar o ferimento' }).click()
  await expect(page.getByText('só acorda com cura')).toBeVisible()
  await page.getByRole('button', { name: 'Pronto para a aventura' }).click()
  await expect(page.getByRole('heading', { name: 'Você já sabe jogar' })).toBeVisible()
  expect(await sobraLateral(page)).toBe(0)
})

test('pelo teclado, e com o armazenamento do celular bloqueado', async ({ aparelho }) => {
  const page = await aparelho('bia', CELULAR, true)
  await page.addInitScript(() => {
    const bloqueado = () => { throw new DOMException('bloqueado', 'SecurityError') }
    Storage.prototype.getItem = bloqueado
    Storage.prototype.setItem = bloqueado
  })
  await page.goto('./#/guia')
  await licao(page, 1)
  await page.getByRole('radio', { name: 'Peço ajuda' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByText('Nem tudo é teste.')).toBeVisible()
  await avancar(page).focus()
  await page.keyboard.press('Enter')
  await asOutras(page)
  await page.getByRole('button', { name: 'Pronto para a aventura' }).focus()
  await page.keyboard.press('Enter')
  await page.getByRole('link', { name: 'Ir para o início' }).click()
  // Terminou, então agora é consulta: as lições todas abertas.
  await page.getByRole('link', { name: 'Como jogar' }).click()
  await expect(page.getByRole('button', { name: /^Lição 5/ })).toBeEnabled()
})
