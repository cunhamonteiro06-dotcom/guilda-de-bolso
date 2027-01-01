import { describe, expect, test } from 'vitest'
import { HEROIS } from '../conteudo/herois'
import { mapaDe } from '../conteudo/aventura/mapas'
import { CAMPO, comPv, heroi, inimigo, luta } from './ajuda'
import { ajustar, type Ajuste } from './ajustes'
import { executar } from './combate'
import type { Combate } from './combate-tipos'
import { sorteioFixo } from './dados'
import { caminhos, ve } from './espaco'
import { censurar, encerrar, montarLuta } from './luta'
import { sugerir } from './sugestao'

const marcas = (c: Combate, id: string) => c.combatentes[id]!.marcas.map((m) => m.id)
const ajusta = (c: Combate, a: Ajuste) => {
  const r = ajustar(c, a, CAMPO)
  if (!r.ok) throw new Error(r.motivo)
  return r
}

test('obstáculo baixo impede de passar, mas não de ver', () => {
  const c = luta(heroi('ladino', 1, 1), inimigo('goblin', 7, 1))
  const lapides = { largura: 30, altura: 3, parede: () => false, baixo: (x: number) => x === 4 }
  expect(ve(lapides, { x: 1, y: 1 }, { x: 7, y: 1 })).toBe(true)
  expect(caminhos(c, 'ladino', lapides).has('5,1')).toBe(false)
  expect(executar(c, { t: 'atacar', autor: 'ladino', alvo: 'goblin', ataque: 'arco-curto' }, lapides, sorteioFixo([2])).ok).toBe(true)
})

describe('montar a luta', () => {
  const mapa = mapaDe('cemiterio')
  const grupo = HEROIS.slice(0, 4).map((h) => ({ id: h.id, ...h.personagem }))
  const c = montarLuta({ grupo, mapa, inimigos: [{ monstro: 'zumbi', quantos: 2 }, { monstro: 'rato-gigante', quantos: 2, oculto: true }] }, () => 10)

  test('todos em lugares diferentes, com nome próprio para cada monstro repetido', () => {
    const todos = Object.values(c.combatentes)
    expect(new Set(todos.map((o) => `${o.x},${o.y}`)).size).toBe(8)
    expect(todos.filter((o) => o.lado === 'monstros').map((o) => o.nome)).toEqual(['Zumbi 1', 'Zumbi 2', 'Rato gigante 1', 'Rato gigante 2'])
    expect(c.ordem).toHaveLength(8)
  })

  test('quem ainda não apareceu não joga, não é alvo e não encerra a luta', () => {
    const d = luta(heroi('guerreiro', 1, 1), { ...inimigo('goblin', 2, 1), oculto: true }, inimigo('zumbi', 5, 1))
    const r = executar(d, { t: 'atacar', autor: 'guerreiro', alvo: 'goblin', ataque: 'espada-longa' }, CAMPO, sorteioFixo([]))
    expect(r).toEqual({ ok: false, motivo: 'Esse alvo não está na luta.' })
    const p = executar(d, { t: 'passar', autor: 'guerreiro' }, CAMPO, sorteioFixo([]))
    expect(p.ok && p.combate.ordem[p.combate.vez]).toBe('zumbi')
    expect(sugerir(d, CAMPO)).toMatchObject({ t: 'atacar', alvo: 'zumbi' }) // não sabe do goblin colado
    const fim = executar(comPv({ ...d, combatentes: { ...d.combatentes, zumbi: { ...d.combatentes.zumbi!, x: 2, y: 2 } } }, 'zumbi', 1), { t: 'atacar', autor: 'guerreiro', alvo: 'zumbi', ataque: 'espada-longa' }, CAMPO, sorteioFixo([20, 1, 1]))
    expect(fim.ok && fim.combate.fim).toBeUndefined()
  })

  test('mais monstros do que lugares marcados: acha um canto livre', () => {
    const cheio = montarLuta({ grupo, mapa, inimigos: [{ monstro: 'goblin', quantos: 8 }] }, () => 10)
    const lugares = Object.values(cheio.combatentes).map((o) => `${o.x},${o.y}`)
    expect(new Set(lugares).size).toBe(12)
    for (const o of Object.values(cheio.combatentes)) expect(mapa.parede(o.x, o.y) || mapa.baixo!(o.x, o.y)).toBe(false)
  })
})

describe('censurar', () => {
  const c = comPv(luta(heroi('guerreiro', 1, 1), { ...inimigo('goblin', 2, 1), oculto: true }, inimigo('ogro', 5, 1), inimigo('zumbi', 6, 1)), 'ogro', 30)
  const v = censurar(c)

  test('o jogador não recebe números dos monstros, nem quem está escondido', () => {
    expect(Object.keys(v.combatentes)).toEqual(['guerreiro', 'ogro', 'zumbi'])
    expect(v.ordem).toEqual(['guerreiro', 'ogro', 'zumbi'])
    const texto = JSON.stringify(v.combatentes.ogro)
    expect(texto).not.toMatch(/"pv":30|68|"ca":11|2d8/)
    expect(v.combatentes.ogro).toMatchObject({ situacao: 'ferido', ataques: [], magias: [], usos: {} })
    expect(v.combatentes.zumbi!.situacao).toBe('inteiro')
    expect(censurar(comPv(c, 'ogro', 10)).combatentes.ogro!.situacao).toBe('grave')
    expect(JSON.stringify(v)).not.toContain('oblin')
  })

  test('os heróis vão completos e quem está na vez continua certo', () => {
    expect(v.combatentes.guerreiro).toEqual(c.combatentes.guerreiro)
    expect(v.ordem[v.vez]).toBe('guerreiro')
    expect(censurar({ ...c, vez: 2 }).vez).toBe(1)
    expect(censurar({ ...c, vez: 1 }).vez).toBe(-1) // alguém escondido está agindo
  })
})

describe('ajustes do mestre', () => {
  const c = luta(heroi('guerreiro', 1, 1), inimigo('goblin', 2, 1), inimigo('zumbi', 9, 9))

  test('mudar a vida derruba, levanta e revive', () => {
    const caiu = ajusta(c, { t: 'vida', alvo: 'guerreiro', pv: 0 }).combate
    expect(caiu.combatentes.guerreiro).toMatchObject({ pv: 0, morte: { falhas: 0 } })
    expect(marcas(caiu, 'guerreiro')).toContain('inconsciente')
    const voltou = ajusta(caiu, { t: 'vida', alvo: 'guerreiro', pv: 5 }).combate
    expect(voltou.combatentes.guerreiro).toMatchObject({ pv: 5, morte: undefined })
    const morto = ajusta(c, { t: 'vida', alvo: 'goblin', pv: 0 }).combate
    expect(morto.combatentes.goblin!.morto).toBe(true)
    expect(ajusta(morto, { t: 'vida', alvo: 'goblin', pv: 4 }).combate.combatentes.goblin).toMatchObject({ pv: 4, morto: false })
    expect(ajusta(c, { t: 'vida', alvo: 'goblin', pv: 999 }).combate.combatentes.goblin!.pv).toBe(10)
  })

  test('a luta acaba e recomeça conforme a vida dos inimigos', () => {
    let x = ajusta(c, { t: 'vida', alvo: 'goblin', pv: 0 }).combate
    x = ajusta(x, { t: 'vida', alvo: 'zumbi', pv: 0 }).combate
    expect(x.fim).toBe('herois')
    expect(ajusta(x, { t: 'vida', alvo: 'zumbi', pv: 1 }).combate.fim).toBeUndefined()
  })

  test('pôr e tirar condição, mudar de lugar, dar a vez, revelar e trazer reforço', () => {
    const preso = ajusta(c, { t: 'marca', alvo: 'goblin', marca: 'contido', liga: true }).combate
    expect(marcas(preso, 'goblin')).toEqual(['contido'])
    expect(marcas(ajusta(preso, { t: 'marca', alvo: 'goblin', marca: 'contido', liga: false }).combate, 'goblin')).toEqual([])
    expect(ajusta(c, { t: 'lugar', alvo: 'goblin', x: 8, y: 3 }).combate.combatentes.goblin).toMatchObject({ x: 8, y: 3 })
    expect(ajustar(c, { t: 'lugar', alvo: 'goblin', x: 1, y: 1 }, CAMPO)).toEqual({ ok: false, motivo: 'Esse lugar está ocupado.' })
    const vez = ajusta(c, { t: 'vez', alvo: 'zumbi' }).combate
    expect([vez.ordem[vez.vez], vez.turno.acao, vez.turno.movimento]).toEqual(['zumbi', true, 4])
    const esconde = { ...c, combatentes: { ...c.combatentes, goblin: { ...c.combatentes.goblin!, oculto: true, x: 1, y: 1 } } }
    const apareceu = ajusta(esconde, { t: 'revelar', alvo: 'goblin' }).combate.combatentes.goblin!
    expect(apareceu.oculto).toBe(false)
    expect([apareceu.x, apareceu.y]).not.toEqual([1, 1]) // alguém já estava ali
    const reforco = ajusta(c, { t: 'chegar', monstro: 'goblin', perto: { x: 9, y: 9 } }).combate
    expect(Object.values(reforco.combatentes).map((o) => o.nome)).toContain('Goblin 2')
    expect(reforco.ordem).toHaveLength(4)
    expect(reforco.ordem[reforco.vez]).toBe('guerreiro') // a vez não muda
    expect(ajusta(c, { t: 'tirar', alvo: 'goblin' }).combate.ordem).toEqual(['guerreiro', 'zumbi'])
  })
})

test('no fim, quem caiu e venceu acorda com 1 de vida; derrota deixa em 0', () => {
  const p = HEROIS[0]!.personagem
  const c = { ...heroi('guerreiro', 1, 1), pv: 0, pocoes: 0 }
  expect(encerrar(p, c, 'herois')).toMatchObject({ pv: 1, pocoes: 0, nome: p.nome })
  expect(encerrar(p, c, 'monstros').pv).toBe(0)
  expect(encerrar(p, { ...c, morto: true }, 'herois').pv).toBe(0)
  expect(encerrar(p, { ...c, pv: 7 }, 'herois').pv).toBe(7)
})
