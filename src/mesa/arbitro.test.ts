import { expect, test } from 'vitest'
import { HEROIS } from '../conteudo/herois'
import type { Acao } from '../regras/combate-tipos'
import { abrirLuta, desfazer, julgarAjuste, julgarPedido, mudancasDosHerois } from './arbitro'
import type { PersonagemDaMesa } from './tipos'

const grupo: PersonagemDaMesa[] = HEROIS.slice(0, 2).map((h, i) => ({ ...h.personagem, id: h.id, dono: ['lia', 'rui'][i]! }))
// Iniciativa: Bento 20 + 1, Dora 15 + 1, goblins 1 + 2.
const dados = () => {
  const fila = [20, 15, 1, 1]
  return () => fila.shift() ?? 10
}
const nova = () => abrirLuta({ lugar: 'trilha', grupo, inimigos: [{ monstro: 'goblin', quantos: 1 }, { monstro: 'lobo', quantos: 1, oculto: true }] }, dados())
const pedido = (autor: string, acao: unknown) => ({ id: 'a', autor, acao: acao as Acao })

test('abre a luta com o diário começado e sem contar do escondido', () => {
  const { guardada, publica } = nova()
  expect(guardada.luta.ordem[0]).toBe('bento')
  expect(publica.diario.at(-1)!.texto).toBe('Vez de Bento Ferraz.')
  expect(JSON.stringify(publica)).not.toMatch(/obo/)
  expect(publica.mapa).toBe('trilha')
})

test('o dono age com o próprio herói; outro jogador, não', () => {
  const { guardada } = nova()
  const esquiva = { t: 'esquivar', autor: 'bento' }
  const ok = julgarPedido(guardada, pedido('lia', esquiva), grupo, () => 10)
  expect(ok.ok && ok.publica.luta.turno.acao).toBe(false)
  expect(ok.ok && ok.publica.diario.at(-1)).toMatchObject({ texto: 'Bento Ferraz se concentra em desviar dos golpes.' })
  expect(julgarPedido(guardada, pedido('rui', esquiva), grupo, () => 10)).toEqual({ ok: false, motivo: 'Esse herói não é seu.' })
  expect(julgarPedido(guardada, pedido('lia', { t: 'passar', autor: 'm1' }), grupo, () => 10)).toEqual({ ok: false, motivo: 'Esse herói não é seu.' })
  expect(julgarPedido(guardada, pedido('rui', { t: 'esquivar', autor: 'dora' }), grupo, () => 10)).toEqual({ ok: false, motivo: 'Ainda não é a vez de Dora Pedrabrava.' })
})

test('pedido quebrado é recusado com educação, sem travar a fila', () => {
  const { guardada } = nova()
  for (const acao of [{}, { t: 'mover', autor: 'bento' }, { t: 'explodir', autor: 'bento' }, { t: 'magia', autor: 'bento', magia: 7 }, { t: 'mover', autor: 'bento', para: { x: 'a', y: null } }]) {
    const r = julgarPedido(guardada, pedido('lia', acao), grupo, () => 10)
    expect(r.ok, JSON.stringify(acao)).toBe(false)
  }
})

test('o diário guarda os últimos 40 e numera sem repetir', () => {
  let g = nova().guardada
  for (let i = 0; i < 60; i++) {
    const r = julgarAjuste(g, { t: 'vida', alvo: 'm1', pv: i % 2 ? 10 : 5 })
    if (!r.ok) throw new Error(r.motivo)
    g = r.guardada
  }
  expect(g.diario).toHaveLength(40)
  expect(new Set(g.diario.map((d) => d.n)).size).toBe(40)
  expect(g.diario.at(-1)!.n).toBeGreaterThan(g.diario[0]!.n)
})

test('desfazer volta a situação e conta que voltou', () => {
  const { guardada } = nova()
  const r = julgarAjuste(guardada, { t: 'vida', alvo: 'bento', pv: 3 })
  if (!r.ok) throw new Error(r.motivo)
  expect(r.guardada.passo).toBe(1)
  const volta = desfazer(r.guardada, JSON.parse(JSON.stringify(guardada.luta)))
  expect(volta.guardada.luta.combatentes.bento!.pv).toBe(12)
  expect(volta.guardada.passo).toBe(0)
  expect(volta.publica.diario.at(-1)!.texto).toBe('O mestre desfez a última ação.')
})

test('a ficha só muda quando algo nela mudou', () => {
  const { guardada } = nova()
  const r = julgarAjuste(guardada, { t: 'vida', alvo: 'bento', pv: 3 })
  if (!r.ok) throw new Error(r.motivo)
  expect(mudancasDosHerois(grupo, guardada.luta, r.guardada.luta)).toEqual([{ id: 'bento', pv: 3, espacos: [0, 0], usos: { 'retomar-o-folego': 2, inspiracao: 1 }, pocoes: 1 }])
  expect(mudancasDosHerois(grupo, guardada.luta, guardada.luta)).toEqual([])
})
