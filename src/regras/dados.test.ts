import { expect, test } from 'vitest'
import { lerDados, rolar, rolarD20, sorteioFixo, somarVantagens } from './dados'

test.each([
  ['2d6+3', { qtd: 2, lados: 6, bonus: 3 }],
  ['1d4', { qtd: 1, lados: 4, bonus: 0 }],
  ['1d8-1', { qtd: 1, lados: 8, bonus: -1 }],
  ['5', { qtd: 0, lados: 0, bonus: 5 }],
])('lê %s', (texto, esperado) => expect(lerDados(texto)).toEqual(esperado))

test('recusa texto que não é de dados', () => {
  expect(() => lerDados('2x6')).toThrow('2x6')
})

test('soma os dados e o bônus', () => {
  expect(rolar('2d6+3', sorteioFixo([4, 5]))).toEqual({ dados: [4, 5], bonus: 3, total: 12 })
})

test('no crítico dobram os dados, não o bônus', () => {
  expect(rolar('1d8+3', sorteioFixo([8, 2]), true)).toEqual({ dados: [8, 2], bonus: 3, total: 13 })
})

test('o total nunca fica abaixo de zero', () => {
  expect(rolar('1d4-3', sorteioFixo([1])).total).toBe(0)
})

test('vantagem fica com o maior, desvantagem com o menor', () => {
  expect(rolarD20('vantagem', sorteioFixo([7, 15]))).toEqual({ dados: [7, 15], valor: 15 })
  expect(rolarD20('desvantagem', sorteioFixo([7, 15]))).toEqual({ dados: [7, 15], valor: 7 })
  expect(rolarD20('normal', sorteioFixo([7]))).toEqual({ dados: [7], valor: 7 })
})

test('vantagem e desvantagem se anulam, não importa quantas', () => {
  expect(somarVantagens('vantagem', 'vantagem', 'desvantagem')).toBe('normal')
  expect(somarVantagens('vantagem', 'vantagem')).toBe('vantagem')
  expect(somarVantagens('desvantagem', 'normal')).toBe('desvantagem')
  expect(somarVantagens()).toBe('normal')
})

test('o sorteio fixo avisa quando acaba ou quando o dado não tem aquele lado', () => {
  expect(() => sorteioFixo([])(6)).toThrow()
  expect(() => sorteioFixo([7])(6)).toThrow()
})
