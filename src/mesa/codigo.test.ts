import { expect, test } from 'vitest'
import { gerarChave, gerarCodigo, lerChave, lerCodigo } from './codigo'

test('o código tem 6 letras, sem as que se confundem com números', () => {
  for (let i = 0; i < 200; i++) expect(gerarCodigo()).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/)
  expect(new Set(Array.from({ length: 50 }, gerarCodigo)).size).toBe(50)
})

test.each([
  ['abcdef', 'ABCDEF'],
  [' ABC def ', 'ABCDEF'],
  ['abc-def', 'ABCDEF'],
  ['https://x.github.io/guilda-de-bolso/#/mesa/ABCDEF', 'ABCDEF'],
])('entende "%s"', (texto, codigo) => expect(lerCodigo(texto)).toBe(codigo))

test.each(['', 'ABC', 'ABCDEFG', 'ABCD1F', 'ABCDEI'])('recusa "%s"', (texto) => expect(lerCodigo(texto)).toBeNull())

test('a chave do mestre vem em grupos e é lida de qualquer jeito', () => {
  const chave = gerarChave()
  expect(chave).toMatch(/^[A-Z]{4}-[A-Z]{4}-[A-Z]{4}$/)
  expect(lerChave(chave.toLowerCase().replaceAll('-', ' '))).toBe(chave)
  expect(lerChave('ABCD')).toBeNull()
})
