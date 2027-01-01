import { expect, test } from 'vitest'
import { modificador, resolverTeste } from './testes'

test.each([[1, -5], [8, -1], [9, -1], [10, 0], [11, 0], [15, 2], [17, 3], [20, 5]])(
  'atributo %i dá modificador %i',
  (atributo, mod) => expect(modificador(atributo)).toBe(mod),
)

test('explica a conta do teste', () => {
  expect(resolverTeste({ d20: 14, bonus: 3, cd: 15 })).toEqual({ total: 17, passou: true, conta: '14 + 3 = 17' })
  expect(resolverTeste({ d20: 9, bonus: -1, cd: 10 })).toEqual({ total: 8, passou: false, conta: '9 − 1 = 8' })
  expect(resolverTeste({ d20: 9, bonus: 0, cd: 9 })).toEqual({ total: 9, passou: true, conta: '9' })
})
