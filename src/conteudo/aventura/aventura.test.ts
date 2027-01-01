import { describe, expect, test } from 'vitest'
import { MONSTROS } from '../monstros'
import { PERICIAS } from '../pericias'
import { LUGARES } from './lugares'
import { cena, SINO } from './sino'

const saidas = (id: string) => {
  const c = cena(id)!
  return [...(c.votacao?.opcoes ?? []), ...(c.seguir ?? [])].map((s) => s.vai)
}

describe('O Sino de Pedrafonte', () => {
  test('os ids não se repetem e a primeira cena existe', () => {
    expect(new Set(SINO.cenas.map((c) => c.id)).size).toBe(SINO.cenas.length)
    expect(cena(SINO.comeco)).toBeDefined()
  })

  test('todo caminho leva a uma cena que existe, e toda cena é alcançável', () => {
    const vistas = new Set([SINO.comeco])
    for (const id of vistas) for (const vai of saidas(id)) {
      expect(cena(vai), `${id} leva a ${vai}`).toBeDefined()
      vistas.add(vai)
    }
    expect([...vistas].sort()).toEqual(SINO.cenas.map((c) => c.id).sort())
  })

  test('nenhuma cena é um beco sem saída, a não ser o fim', () => {
    for (const c of SINO.cenas) expect(saidas(c.id).length > 0 || c.fim, c.id).toBeTruthy()
  })

  test.each(SINO.cenas.map((c) => [c.id, c] as const))('%s: completa e boa de ler em voz alta', (_id, c) => {
    expect(LUGARES[c.lugar]).toBeDefined()
    const leitura = c.ler.join(' ')
    expect(leitura.length).toBeGreaterThan(200)
    expect(leitura.length).toBeLessThan(1100) // pouco mais de um minuto falando
    expect(c.objetivo.length).toBeLessThan(90)
    expect(c.mestre.length).toBeGreaterThan(0)
    expect(c.seJogadores.length).toBeGreaterThanOrEqual(2)
    for (const t of c.testes) {
      expect(t.cd).toBeGreaterThanOrEqual(8)
      expect(t.cd).toBeLessThanOrEqual(18)
      if (t.teste.de === 'pericia') expect(PERICIAS[t.teste.id]).toBeDefined()
      expect(t.passou && t.falhou).toBeTruthy()
    }
    for (const i of c.inimigos ?? []) {
      expect(MONSTROS[i.monstro], i.monstro).toBeDefined()
      expect(i.quantos[0]).toBeLessThanOrEqual(i.quantos[2])
    }
    if (c.votacao) expect(c.votacao.opcoes.length).toBeGreaterThanOrEqual(2)
  })
})
