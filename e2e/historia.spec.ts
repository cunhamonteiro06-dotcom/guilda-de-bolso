import { aba, criarMesa, expect, registro, rolar, sentar, sobraLateral, test, type Page } from './apoio'

const teste = (p: Page) => p.getByRole('region', { name: 'Teste pedido pelo mestre' })
const votacao = (p: Page) => p.getByRole('region', { name: 'Votação', exact: true })
const andamento = (p: Page, qual: 'Teste' | 'Votação') => p.getByRole('region', { name: `${qual} em andamento` })

test('o mestre conduz o começo da aventura e o grupo responde', async ({ aparelho }) => {
  const mestre = await aparelho('mestre', { width: 1280, height: 800 })
  const codigo = await criarMesa(mestre)
  const lia = await aparelho('lia')
  await sentar(lia, codigo, 'Lia', 'Bento')
  const rui = await aparelho('rui')
  await sentar(rui, codigo, 'Rui', 'Cael')
  await expect(lia.getByText('O mestre ainda não começou a história')).toBeVisible()

  await expect(mestre.getByText('É a terceira noite sem o sino')).toBeVisible()
  await expect(mestre.getByRole('button', { name: 'Pedir teste: Olhar a torre de longe' })).toBeDisabled()
  await mestre.getByRole('button', { name: 'Começar a aventura' }).click()
  await expect(lia.getByRole('heading', { name: 'A praça às escuras' })).toBeVisible()
  await expect(lia.getByText('Descubram quem levou o sino de Pedrafonte.')).toBeVisible()
  await expect(lia.getByRole('img', { name: /Praça de uma vila/ })).toHaveAttribute('data-estado', 'pronta')
  await expect(lia.getByText('Amália suspeita')).toBeHidden() // segredo do mestre

  // O pedido chega em qualquer aba, sem contar a dificuldade.
  await aba(lia, 'Dados')
  await mestre.getByRole('button', { name: 'Pedir teste: Olhar a torre de longe' }).click()
  await mestre.getByRole('dialog').getByRole('button', { name: 'Pedir', exact: true }).click()
  await expect(teste(lia).getByRole('heading', { name: 'Olhar a torre de longe' })).toBeVisible()
  await expect(teste(lia)).not.toContainText('Precisa tirar')
  await expect(andamento(mestre, 'Teste')).toContainText('dificuldade 10 (escondida)')
  await teste(lia).getByRole('button', { name: 'Rolar Percepção' }).click()
  const total = await rolar(lia)
  await lia.getByRole('button', { name: 'Pronto' }).click()
  const linha = andamento(mestre, 'Teste').getByRole('listitem').filter({ hasText: 'Bento' })
  await expect(linha).toContainText(total >= 10 ? 'Conseguiu' : 'Falhou')
  await expect(linha.locator('output')).toHaveText(String(total))
  await expect(andamento(mestre, 'Teste').getByRole('listitem').filter({ hasText: 'Cael' })).toContainText('Esperando')
  await expect(teste(lia)).toBeHidden() // já respondeu: não atrapalha as outras abas
  await aba(lia, 'Cena')
  await expect(teste(lia)).toContainText(`Você tirou ${total}`)
  await mestre.getByRole('button', { name: 'Encerrar o teste' }).click()
  await expect(teste(rui)).toBeHidden()

  // Votação com empate, e com alguém que chega no meio.
  await mestre.getByRole('button', { name: 'Abrir a votação' }).click()
  await votacao(lia).getByRole('radio', { name: /Subir na torre/ }).click()
  await votacao(rui).getByRole('radio', { name: /Subir na torre/ }).click()
  await votacao(rui).getByRole('radio', { name: /Ver o que há no cemitério/ }).click() // mudou de ideia
  await expect(andamento(mestre, 'Votação')).toContainText('2 de 2 votaram. Deu empate')
  const zeca = await aparelho('zeca')
  await sentar(zeca, codigo, 'Zeca', 'Tobias')
  await votacao(zeca).getByRole('radio', { name: /cemitério/ }).click()
  await expect(andamento(mestre, 'Votação')).toContainText('3 de 3 votaram')
  await expect(andamento(mestre, 'Votação').getByRole('button', { name: /cemitério/ })).toContainText('Rui, Zeca')
  await mestre.getByRole('button', { name: 'Encerrar com: Ver o que há no cemitério' }).click()
  await expect(votacao(lia)).toContainText('Foi a escolha do grupo')
  await expect(votacao(lia).getByRole('radio', { name: /torre/ })).toBeDisabled()

  await mestre.getByRole('button', { name: 'Ir para "As covas remexidas"' }).click()
  await expect(lia.getByRole('heading', { name: 'As covas remexidas' })).toBeVisible()
  await expect(votacao(lia)).toBeHidden()
  await expect(mestre.getByText('1 × Zumbi')).toBeVisible()
  await expect(registro(mestre)).toContainText('O grupo decidiu: Ver o que há no cemitério')
  for (const p of [lia, rui, zeca, mestre]) expect(await sobraLateral(p)).toBe(0)

  // Recarregar não perde o ponto da história.
  await Promise.all([mestre.reload(), lia.reload()])
  await expect(lia.getByRole('heading', { name: 'As covas remexidas' })).toBeVisible()
  await expect(mestre.getByText('O grupo está aqui.')).toBeVisible()
})

test('improviso: teste com dificuldade à mostra, votação própria, cena livre e notas', async ({ aparelho }) => {
  const mestre = await aparelho('mestre', { width: 1280, height: 800 })
  const codigo = await criarMesa(mestre)
  const lia = await aparelho('lia')
  await sentar(lia, codigo, 'Lia', 'Nina')
  const rui = await aparelho('rui')
  await sentar(rui, codigo, 'Rui', 'Bento')

  await mestre.getByRole('button', { name: 'Pedir outro teste' }).click()
  const janela = mestre.getByRole('dialog')
  await janela.getByLabel('O que eles tentam').fill('Passar sem barulho')
  await janela.getByRole('combobox', { name: 'Teste', exact: true }).selectOption({ label: 'Furtividade' })
  await janela.getByRole('combobox', { name: 'Dificuldade', exact: true }).selectOption('15')
  await janela.getByLabel('Nina Pé-Leve').uncheck()
  await janela.getByLabel('Mostrar a dificuldade').check()
  await janela.getByRole('button', { name: 'Pedir', exact: true }).click()
  await expect(teste(rui)).toContainText('Precisa tirar 15 ou mais')
  await expect(teste(lia)).toBeHidden() // não foi chamada
  await teste(rui).getByRole('button', { name: 'Rolar Furtividade' }).click()
  await expect(rui.getByRole('radio', { name: 'Desvantagem' })).toBeChecked() // a cota de malha faz barulho
  await rui.getByRole('button', { name: 'Fechar' }).click()

  await mestre.getByRole('button', { name: 'Abrir votação', exact: true }).click()
  await janela.getByLabel('Pergunta').fill('Confiam no goblin?')
  await janela.getByLabel('Opção 1').fill('Sim')
  await expect(janela.getByRole('button', { name: 'Abrir votação' })).toBeDisabled()
  await janela.getByLabel('Opção 2').fill('De jeito nenhum')
  await janela.getByRole('button', { name: 'Abrir votação' }).click()
  await votacao(lia).getByRole('radio', { name: /De jeito nenhum/ }).click()
  await expect(andamento(mestre, 'Votação')).toContainText('1 de 2 votaram')

  await mestre.getByRole('button', { name: 'Cena livre' }).click()
  await janela.getByLabel('Nome do lugar').fill('Casa do moleiro')
  await janela.getByLabel('O que os jogadores leem').fill('Por que ele se trancou?')
  await janela.getByRole('button', { name: 'Levar o grupo para lá' }).click()
  await expect(lia.getByRole('heading', { name: 'Casa do moleiro' })).toBeVisible()
  await expect(votacao(lia)).toBeHidden()

  await mestre.getByLabel('Suas notas').fill('O moleiro viu tudo.')
  await aba(mestre, 'Dados') // sai sem esperar
  await aba(mestre, 'História')
  await expect(mestre.getByLabel('Suas notas')).toHaveValue('O moleiro viu tudo.')
  await mestre.reload()
  await expect(mestre.getByLabel('Suas notas')).toHaveValue('O moleiro viu tudo.')
  await expect(mestre.getByText('Cena livre: conte o que quiser.')).toBeVisible()
  await mestre.getByRole('button', { name: /^A torre vazia/ }).click()
  await mestre.getByRole('button', { name: 'Levar o grupo para cá' }).click()
  await expect(lia.getByRole('heading', { name: 'A torre vazia' })).toBeVisible()
  await expect(mestre.getByLabel('Suas notas')).toHaveValue('O moleiro viu tudo.') // mudar de cena não mexe nas notas
})
