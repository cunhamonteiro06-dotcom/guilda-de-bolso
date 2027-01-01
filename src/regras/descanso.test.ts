import { expect, test } from 'vitest'
import { criarPersonagem, subirDeNivel } from '../conteudo/criar'
import { heroi } from './ajuda'
import { descansar, voltarDoCombate } from './descanso'

const mago = criarPersonagem({ nome: 'Íris', classe: 'mago', especie: 'elfo' })
const mago3 = subirDeNivel(subirDeNivel(mago))
const guerreiro = criarPersonagem({ nome: 'Bento', classe: 'guerreiro', especie: 'humano' })

test('descanso longo recupera tudo, menos as poções', () => {
  const p = descansar({ ...mago, pv: 1, espacos: [0, 0], usos: { 'recuperacao-arcana': 0 }, pocoes: 0 }, 'longo')
  expect(p).toMatchObject({ pv: 8, espacos: [2, 0], usos: { 'recuperacao-arcana': 1 }, pocoes: 0 })
})

test('descanso curto recupera metade da vida e parte dos usos', () => {
  const p = descansar({ ...guerreiro, pv: 2, usos: { 'retomar-o-folego': 0, inspiracao: 0 } }, 'curto')
  expect(p.pv).toBe(8) // 2 + metade de 12
  expect(p.usos).toEqual({ 'retomar-o-folego': 1, inspiracao: 0 })
  expect(descansar({ ...guerreiro, pv: 11 }, 'curto').pv).toBe(12)
  expect(descansar({ ...guerreiro, pv: 0 }, 'curto').pv).toBe(6)
})

test('recuperação arcana no descanso curto, uma vez por dia e só se precisar', () => {
  const p = descansar({ ...mago, espacos: [0, 0] }, 'curto')
  expect(p).toMatchObject({ espacos: [1, 0], usos: { 'recuperacao-arcana': 0 } })
  expect(descansar({ ...p, espacos: [0, 0] }, 'curto').espacos).toEqual([0, 0])
  expect(descansar(mago, 'curto').usos['recuperacao-arcana']).toBe(1)
  expect(descansar({ ...mago3, espacos: [1, 1] }, 'curto').espacos).toEqual([1, 2])
  expect(descansar({ ...mago3, espacos: [1, 2] }, 'curto').espacos).toEqual([3, 2])
})

test('o que aconteceu na luta volta para o personagem', () => {
  const c = { ...heroi('mago', 1, 1), pv: 3, espacos: [1, 0] as [number, number], pocoes: 0, usos: { 'recuperacao-arcana': 1 } }
  expect(voltarDoCombate(mago, c)).toMatchObject({ nome: 'Íris', pv: 3, espacos: [1, 0], pocoes: 0 })
  // A vida extra do Auxílio não passa do máximo da ficha.
  expect(voltarDoCombate(mago, { ...c, pv: 13 }).pv).toBe(8)
})
