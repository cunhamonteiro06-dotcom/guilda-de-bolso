import { expect, test } from 'vitest'
import { lerRota } from './rota'

test('link sem destino abre o início', () => {
  expect(lerRota('')).toEqual({ tela: 'inicio' })
  expect(lerRota('#/')).toEqual({ tela: 'inicio' })
})

test('abre a tela Sobre', () => {
  expect(lerRota('#/sobre')).toEqual({ tela: 'sobre' })
})

test('link desconhecido abre o início em vez de uma tela vazia', () => {
  expect(lerRota('#/xyz')).toEqual({ tela: 'inicio' })
})
