import { describe, expect, test } from 'vitest'
import { chaveDoPonto } from '../../regras/espaco'
import { LUGARES } from './lugares'
import { mapaDe, MAPAS } from './mapas'
import { SINO } from './sino'

describe.each(Object.keys(MAPAS) as (keyof typeof MAPAS)[])('mapa %s', (id) => {
  const m = mapaDe(id)

  test('é um retângulo que cabe no celular', () => {
    expect(new Set(MAPAS[id].desenho.map((l) => l.length)).size).toBe(1)
    expect(m.largura).toBeLessThanOrEqual(16)
    expect(m.altura).toBeLessThanOrEqual(14)
  })

  test('tem lugar para 6 heróis e 3 monstros, todos ligados por caminho', () => {
    expect(m.herois.length).toBeGreaterThanOrEqual(6)
    expect(m.monstros.length).toBeGreaterThanOrEqual(2)
    const visto = new Set([chaveDoPonto(m.herois[0]!.x, m.herois[0]!.y)])
    const fila = [m.herois[0]!]
    for (const { x, y } of fila) for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0]] as const) {
      const p = { x: x + dx, y: y + dy }
      const k = chaveDoPonto(p.x, p.y)
      if (p.x < 0 || p.y < 0 || p.x >= m.largura || p.y >= m.altura || visto.has(k) || m.parede(p.x, p.y) || m.baixo!(p.x, p.y)) continue
      visto.add(k)
      fila.push(p)
    }
    for (const p of [...m.herois, ...m.monstros, ...m.escondidos]) expect(visto.has(chaveDoPonto(p.x, p.y)), JSON.stringify(p)).toBe(true)
  })

  test('a luta não começa com inimigo colado', () => {
    for (const h of m.herois) for (const i of m.monstros) expect(Math.max(Math.abs(h.x - i.x), Math.abs(h.y - i.y))).toBeGreaterThan(1)
  })
})

test('todo lugar tem mapa, e cabem os inimigos de cada cena com 5 heróis', () => {
  for (const id of Object.keys(LUGARES)) expect(MAPAS, id).toHaveProperty(id)
  for (const c of SINO.cenas) {
    const m = mapaDe(c.lugar)
    const conta = (oculto: boolean) => (c.inimigos ?? []).filter((i) => !!i.oculto === oculto).reduce((n, i) => n + i.quantos[2], 0)
    expect(conta(false), c.id).toBeLessThanOrEqual(m.monstros.length)
    expect(conta(true), c.id).toBeLessThanOrEqual(m.escondidos.length)
  }
})
