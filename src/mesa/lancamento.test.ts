import { expect, test } from 'vitest'
import { sorteioFixo } from '../regras/dados'
import { lancarD20, lancarDados } from './lancamento'

test('teste simples', () => {
  expect(lancarD20({ titulo: 'Percepção', bonus: 3 }, sorteioFixo([14]))).toEqual({
    tipo: 'teste', titulo: 'Percepção', texto: '14 + 3 = 17', valor: 17, d20: [14], destaque: null,
  })
})

test('vantagem e desvantagem mostram os dois dados', () => {
  expect(lancarD20({ titulo: 'x', bonus: 5, vantagem: 'vantagem' }, sorteioFixo([7, 18]))).toMatchObject({ texto: '7 e 18, vale o maior: 18 + 5 = 23', valor: 23, d20: [7, 18] })
  expect(lancarD20({ titulo: 'x', bonus: 0, vantagem: 'desvantagem' }, sorteioFixo([7, 18]))).toMatchObject({ texto: '7 e 18, vale o menor: 7', valor: 7 })
})

test('20 e 1 no dado ganham destaque, não o total', () => {
  expect(lancarD20({ titulo: 'x', bonus: -1 }, sorteioFixo([20])).destaque).toBe('critico')
  expect(lancarD20({ titulo: 'x', bonus: 9 }, sorteioFixo([1])).destaque).toBe('falha')
  expect(lancarD20({ titulo: 'x', bonus: 6 }, sorteioFixo([14])).destaque).toBeNull()
})

test('a sorte do pequenino rola de novo o 1, uma vez', () => {
  expect(lancarD20({ titulo: 'x', bonus: 2, sorte: true }, sorteioFixo([1, 16]))).toMatchObject({ texto: 'Sorte: o 1 virou 16. 16 + 2 = 18', d20: [16], destaque: null })
  expect(lancarD20({ titulo: 'x', bonus: 2, sorte: true }, sorteioFixo([1, 1]))).toMatchObject({ valor: 3, destaque: 'falha' })
})

test('dados de dano e dados soltos', () => {
  expect(lancarDados({ titulo: 'Machado', dados: '1d12+3', tipo: 'dano' }, sorteioFixo([9]))).toEqual({
    tipo: 'dano', titulo: 'Machado', texto: '9 + 3 = 12', valor: 12, d20: [], destaque: null,
  })
  expect(lancarDados({ titulo: 'x', dados: '1d8+3', tipo: 'dano', critico: true }, sorteioFixo([8, 2])).texto).toBe('8 + 2 + 3 = 13')
  expect(lancarDados({ titulo: 'x', dados: '1d6-1' }, sorteioFixo([1]))).toMatchObject({ tipo: 'livre', texto: '1 − 1 = 0', valor: 0 })
  expect(lancarDados({ titulo: 'x', dados: '1d6' }, sorteioFixo([4])).texto).toBe('4')
})
