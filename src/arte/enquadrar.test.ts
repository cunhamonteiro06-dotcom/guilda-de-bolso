import { expect, test } from 'vitest'
import { enquadrar } from './enquadrar'

test('cada ponto do desenho ocupa um número inteiro de pixels da tela', () => {
  expect(enquadrar(390, 844)).toMatchObject({ largura: 195, altura: 422 })
  expect(enquadrar(1280, 800)).toMatchObject({ largura: 427, altura: 267 })
})

test('no celular em pé a praça fica acima do texto, centralizada', () => {
  const { x, y, altura } = enquadrar(390, 844)
  const fogo = altura / 2 - y // linha da fogueira, de cima para baixo
  expect(x).toBe(2)
  expect(fogo / altura).toBeCloseTo(0.43, 1)
})

test('na tela larga a praça vai para a direita, longe do texto', () => {
  const { x, largura } = enquadrar(1280, 800)
  const fogo = largura / 2 - x
  expect(fogo / largura).toBeCloseTo(0.67, 1)
})
