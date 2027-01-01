import { expect, test } from 'vitest'
import { lerRota } from './rota'

test('link sem destino abre o início', () => {
  expect(lerRota('')).toEqual({ tela: 'inicio' })
  expect(lerRota('#/')).toEqual({ tela: 'inicio' })
})

test('abre as outras telas', () => {
  expect(lerRota('#/sobre')).toEqual({ tela: 'sobre' })
  expect(lerRota('#/guia')).toEqual({ tela: 'guia' })
  expect(lerRota('#/criar')).toEqual({ tela: 'criar' })
  expect(lerRota('#/mesa/ABCDEF')).toEqual({ tela: 'mesa', codigo: 'ABCDEF' })
  expect(lerRota('#/mesa/abcdef')).toEqual({ tela: 'mesa', codigo: 'ABCDEF' })
})

test('link desconhecido ou com código quebrado abre o início em vez de uma tela vazia', () => {
  expect(lerRota('#/xyz')).toEqual({ tela: 'inicio' })
  expect(lerRota('#/mesa/123')).toEqual({ tela: 'inicio' })
  expect(lerRota('#/mesa')).toEqual({ tela: 'inicio' })
})
