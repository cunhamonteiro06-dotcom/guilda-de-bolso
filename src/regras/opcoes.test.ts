import { describe, expect, test } from 'vitest'
import { CAMPO, comPv, heroi, inimigo, luta } from './ajuda'
import { executar } from './combate'
import { censurar } from './luta'
import { descrever, magiasDeMira, opcoesContra, opcoesGerais } from './opcoes'

const nomes = (l: { nome: string }[]) => l.map((o) => o.nome)

describe('ao tocar em alguém', () => {
  test('inimigo ao alcance: os ataques possíveis, com o motivo da vantagem', () => {
    const c = luta(heroi('ladino', 1, 1), inimigo('ogro', 2, 1), heroi('guerreiro', 3, 1))
    c.combatentes.ogro!.marcas = [{ id: 'caido' }]
    const l = opcoesContra(censurar(c), CAMPO, 'ladino', 'ogro')
    expect(nomes(l)).toEqual(['Espada curta', 'Adaga', 'Arco curto', 'Adaga (arremesso)'])
    expect(l[0]).toMatchObject({ vantagem: 'vantagem', motivos: ['alvo no chão'], detalhe: '+5 para acertar, 1d6+3 de dano' })
    expect(l[2]).toMatchObject({ vantagem: 'normal', motivos: ['alvo no chão', 'inimigo colado'] })
  })

  test('longe demais: diz o que falta em vez de sumir', () => {
    const c = luta(heroi('guerreiro', 1, 1), inimigo('ogro', 29, 1))
    const l = opcoesContra(c, CAMPO, 'guerreiro', 'ogro')
    expect(l.every((o) => o.impedimento === 'Ogro está fora do alcance.')).toBe(true)
  })

  test('mago contra inimigo: truques e magias com espaço', () => {
    const c = luta(heroi('mago', 1, 1), inimigo('ogro', 6, 1))
    const l = opcoesContra(c, CAMPO, 'mago', 'ogro').filter((o) => !o.impedimento)
    expect(nomes(l)).toEqual(expect.arrayContaining(['Raio de fogo', 'Raio de gelo', 'Mísseis mágicos']))
    expect(nomes(l)).not.toContain('Sono') // essa mira um lugar
    const seco = { ...c, combatentes: { ...c.combatentes, mago: { ...c.combatentes.mago!, espacos: [0, 0] as [number, number] } } }
    expect(opcoesContra(seco, CAMPO, 'mago', 'ogro').find((o) => o.nome === 'Mísseis mágicos')!.impedimento).toContain('não tem mais espaços')
  })

  test('amigo ferido: cura, poção e socorro', () => {
    const c = comPv(luta(heroi('clerigo', 1, 1, { nivel: 2 }), heroi('mago', 1, 2), inimigo('ogro', 9, 1)), 'mago', 2)
    const l = nomes(opcoesContra(c, CAMPO, 'clerigo', 'mago').filter((o) => !o.impedimento))
    expect(l).toEqual(expect.arrayContaining(['Curar ferimentos', 'Palavra curativa', 'Poção de cura', 'Canalizar: curar', 'Bênção', 'Escudo da fé']))
    expect(l).not.toContain('Chama sagrada')
    c.combatentes.mago = { ...c.combatentes.mago!, pv: 0, morte: { sucessos: 0, falhas: 1, estavel: false } }
    expect(nomes(opcoesContra(c, CAMPO, 'clerigo', 'mago'))).toContain('Estabilizar')
  })
})

describe('opções gerais', () => {
  test('o que cada um pode fazer sem alvo', () => {
    expect(nomes(opcoesGerais(luta(heroi('guerreiro', 1, 1), inimigo('ogro', 9, 1)), CAMPO, 'guerreiro'))).toEqual(['Correr', 'Esquivar', 'Esconder-se', 'Retomar o fôlego'])
    const l = nomes(opcoesGerais(luta(heroi('ladino', 1, 1, { nivel: 3 }), inimigo('ogro', 9, 1)), CAMPO, 'ladino'))
    expect(l).toEqual(expect.arrayContaining(['Correr (ação bônus)', 'Esconder-se (ação bônus)', 'Mira firme']))
    const c = luta(heroi('mago', 1, 1), inimigo('ogro', 9, 1))
    c.combatentes.mago!.marcas = [{ id: 'caido' }]
    expect(nomes(opcoesGerais(c, CAMPO, 'mago'))[0]).toBe('Levantar-se')
  })

  test('todas as opções sem impedimento são aceitas pelas regras', () => {
    const c = luta(heroi('clerigo', 4, 4, { nivel: 3 }), heroi('guerreiro', 4, 5), inimigo('zumbi', 5, 4))
    for (const o of [...opcoesGerais(c, CAMPO, 'clerigo'), ...['clerigo', 'guerreiro', 'zumbi'].flatMap((a) => opcoesContra(c, CAMPO, 'clerigo', a))]) {
      if (!o.impedimento) expect(executar(c, o.acao, CAMPO, () => 1).ok, o.nome).toBe(true)
    }
  })
})

test('magias que miram um lugar ou vários alvos, com os círculos que ainda dá', () => {
  const l = magiasDeMira(luta(heroi('mago', 1, 1, { nivel: 3 })), 'mago')
  expect(l.find((m) => m.id === 'sono')).toMatchObject({ mira: 'lugar', circulos: [1, 2] })
  expect(l.find((m) => m.id === 'misseis-magicos')).toMatchObject({ mira: 'alvos', circulos: [1, 2], max: 3 })
  expect(l.find((m) => m.id === 'despedacar')).toMatchObject({ circulos: [2] })
  expect(l.map((m) => m.id)).not.toContain('raio-de-fogo')
})

test('descreve a ação em português', () => {
  const c = luta(heroi('guerreiro', 1, 1), inimigo('ogro', 2, 1))
  expect(descrever({ t: 'atacar', autor: 'guerreiro', alvo: 'ogro', ataque: 'espada-longa' }, c)).toBe('Atacar Ogro com Espada longa')
  expect(descrever({ t: 'mover', autor: 'guerreiro', para: { x: 3, y: 4 } }, c)).toBe('Andar 4,5 m')
  expect(descrever({ t: 'passar', autor: 'guerreiro' }, c)).toBe('Passar a vez')
  expect(descrever({ t: 'magia', autor: 'guerreiro', magia: 'teia', circulo: 0, alvos: ['ogro'] }, c)).toBe('Lançar Teia em Ogro')
  expect(descrever({ t: 'habilidade', autor: 'guerreiro', habilidade: 'retomar-o-folego' }, c)).toBe('Usar Retomar o fôlego')
})
