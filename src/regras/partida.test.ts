import { describe, expect, test } from 'vitest'
import { subirDeNivel, tituloDe } from '../conteudo/criar'
import { HEROIS } from '../conteudo/herois'
import { monstro } from '../conteudo/monstros'
import { combatenteDoHeroi, combatenteDoMonstro, executar, iniciarCombate } from './combate'
import type { Combate, Mapa } from './combate-tipos'
import type { Sorteio } from './dados'
import { calcularFicha } from './ficha'
import { sugerir } from './sugestao'
import { CAMPO, heroi, inimigo, luta } from './ajuda'
import type { Nivel } from './tipos'

/** Sorteio que se repete igual para a mesma semente. */
function semente(n: number): Sorteio {
  let s = n
  return (lados) => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return (((t ^ (t >>> 14)) >>> 0) % lados) + 1
  }
}

// Duas salas ligadas por uma porta.
const SALAS: Mapa = { largura: 16, altura: 10, parede: (x, y) => x === 8 && y !== 4 && y !== 5 }

function lutar(n: number, nivel: Nivel, monstros: string[], mapa = SALAS) {
  const sorteio = semente(n)
  const quatro = [0, 2, 4, 6].map((i) => HEROIS[i]!.personagem)
  const grupo = quatro.map((p, i) => {
    let q = p
    while (q.nivel < nivel) q = subirDeNivel(q)
    return combatenteDoHeroi(`h${i}`, q, { x: 2, y: 2 + i })
  })
  const outros = monstros.map((m, i) => combatenteDoMonstro(`m${i}`, monstro(m), { x: 12 + (i % 2), y: 2 + i }))
  let c = iniciarCombate([...grupo, ...outros], sorteio)
  const diario: string[] = []
  for (let passo = 0; !c.fim; passo++) {
    if (passo > 3000) throw new Error(`A luta não termina: rodada ${c.rodada}`)
    const acao = sugerir(c, mapa)
    const r = executar(c, acao, mapa, sorteio)
    if (!r.ok) throw new Error(`${JSON.stringify(acao)} foi recusada: ${r.motivo}`)
    c = r.combate
    diario.push(...r.eventos.map((e) => e.texto))
    conferir(c)
  }
  return { c, diario }
}

function conferir(c: Combate) {
  const lugares = new Set<string>()
  for (const o of Object.values(c.combatentes)) {
    if (o.pv < 0 || o.pv > o.pvMax || !Number.isInteger(o.pv)) throw new Error(`${o.nome} com ${o.pv} de ${o.pvMax}`)
    if (o.lado === 'herois' && !o.morto && (o.pv === 0) !== !!o.morte) throw new Error(`${o.nome}: vida e morte não combinam`)
    if (o.espacos.some((e) => e < 0) || Object.values(o.usos).some((u) => u < 0)) throw new Error(`${o.nome} gastou o que não tinha`)
    if (o.morto) continue
    const lugar = `${o.x},${o.y}`
    if (lugares.has(lugar)) throw new Error(`Dois no mesmo lugar: ${lugar}`)
    lugares.add(lugar)
  }
}

describe('sugestão', () => {
  const sugestao = (c: Combate, mapa = CAMPO) => sugerir(c, mapa)

  test('ataca quem está ao alcance, chega perto de quem não está', () => {
    expect(sugestao(luta(inimigo('zumbi', 2, 1), heroi('mago', 1, 1)))).toEqual({ t: 'atacar', autor: 'zumbi', alvo: 'mago', ataque: 'pancada' })
    const longe = sugestao(luta(inimigo('zumbi', 9, 1), heroi('mago', 1, 1)))
    expect(longe).toMatchObject({ t: 'mover', autor: 'zumbi', para: { x: 5 } })
  })

  test('quem tem arco atira de longe em vez de andar', () => {
    expect(sugestao(luta(inimigo('goblin', 9, 1), heroi('mago', 1, 1)))).toMatchObject({ t: 'atacar', ataque: 'arco-curto' })
  })

  test('a aranha prende antes de morder', () => {
    expect(sugestao(luta(inimigo('aranha-gigante', 7, 1), heroi('mago', 1, 1)))).toMatchObject({ t: 'magia', magia: 'teia', alvos: ['mago'] })
  })

  test('não bate em quem já caiu se houver outro de pé', () => {
    const c = luta(inimigo('zumbi', 2, 2), heroi('mago', 1, 1), heroi('guerreiro', 3, 3))
    c.combatentes.mago = { ...c.combatentes.mago!, pv: 0, morte: { sucessos: 0, falhas: 0, estavel: false }, marcas: [{ id: 'inconsciente' }] }
    expect(sugestao(c)).toMatchObject({ t: 'atacar', alvo: 'guerreiro' })
  })

  test('o mago usa magia, o clérigo levanta quem caiu, o ferido se cuida', () => {
    expect(sugestao(luta(heroi('mago', 1, 1), inimigo('ogro', 6, 1)))).toMatchObject({ t: 'magia', magia: 'misseis-magicos' })
    const c = luta(heroi('clerigo', 1, 1), heroi('mago', 4, 1), inimigo('ogro', 9, 1))
    c.combatentes.mago = { ...c.combatentes.mago!, pv: 0, morte: { sucessos: 0, falhas: 0, estavel: false } }
    expect(sugestao(c)).toMatchObject({ t: 'magia', magia: 'palavra-curativa', alvos: ['mago'] })
    const g = luta(heroi('guerreiro', 1, 1), inimigo('ogro', 2, 1))
    g.combatentes.guerreiro!.pv = 3
    expect(sugestao(g)).toMatchObject({ t: 'habilidade', habilidade: 'retomar-o-folego' })
  })

  test('quem está longe corre: anda, gasta a ação e anda de novo', () => {
    let c = luta(inimigo('zumbi', 15, 1), heroi('mago', 1, 1))
    const feitas: string[] = []
    while (c.ordem[c.vez] === 'zumbi') {
      const acao = sugestao(c)
      feitas.push(acao.t)
      const r = executar(c, acao, CAMPO, () => 1)
      if (!r.ok) throw new Error(r.motivo)
      c = r.combate
    }
    expect(feitas).toEqual(['mover', 'correr', 'mover', 'passar'])
    expect(c.combatentes.zumbi!.x).toBe(7)
  })

  test('passa a vez quando não há o que fazer', () => {
    const preso: Mapa = { ...CAMPO, parede: (x) => x === 5 }
    expect(sugestao(luta(inimigo('zumbi', 9, 1), heroi('mago', 1, 1)), preso)).toEqual({ t: 'passar', autor: 'zumbi' })
  })
})

describe('lutas inteiras', () => {
  test('a mesma semente repete a mesma luta', () => {
    expect(lutar(7, 1, ['goblin', 'goblin', 'lobo']).diario).toEqual(lutar(7, 1, ['goblin', 'goblin', 'lobo']).diario)
  })

  // Faixas largas de propósito: avisam se uma mudança deixar uma luta impossível ou sem graça.
  test.each([
    ['fácil, nível 1', 1, ['goblin', 'goblin', 'rato-gigante'], 0.9, 1],
    ['média, nível 1', 1, ['goblin', 'goblin', 'goblin', 'lobo'], 0.6, 1],
    ['mortos, nível 2', 2, ['esqueleto', 'esqueleto', 'zumbi', 'zumbi', 'carnical'], 0.6, 1],
    ['chefe, nível 3', 3, ['inumano', 'zumbi', 'zumbi'], 0.5, 1],
  ] as const)('%s: termina sempre e os heróis ganham na medida', (_nome, nivel, monstros, min, max) => {
    const N = 120
    const lutas = Array.from({ length: N }, (_, i) => lutar(i + 1, nivel, [...monstros]))
    const vitorias = lutas.filter((l) => l.c.fim === 'herois').length / N
    expect(vitorias).toBeGreaterThanOrEqual(min)
    expect(vitorias).toBeLessThanOrEqual(max)
  }, 30_000)
})

test('8 heróis prontos: dois de cada classe, nomes diferentes, ficha válida', () => {
  expect(HEROIS).toHaveLength(8)
  for (const classe of ['guerreiro', 'ladino', 'clerigo', 'mago']) expect(HEROIS.filter((h) => h.personagem.classe === classe)).toHaveLength(2)
  expect(new Set(HEROIS.map((h) => h.personagem.nome)).size).toBe(8)
  expect(HEROIS.map((h) => tituloDe(h.personagem))).toEqual([
    'Guerreiro humano', 'Guerreira anã', 'Ladina pequenina', 'Ladino elfo', 'Clériga humana', 'Clérigo anão', 'Maga elfa', 'Mago pequenino',
  ])
  for (const { personagem: p } of HEROIS) {
    const f = calcularFicha(p)
    expect(p.pv, p.nome).toBe(f.pvMax)
    expect(f.ataques.length, p.nome).toBeGreaterThan(0)
    expect(p.historia.length, p.nome).toBeGreaterThan(60)
  }
})
