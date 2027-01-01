import { expect, test } from 'vitest'
import { criarPersonagem } from '../conteudo/criar'
import { calcularFicha } from '../regras/ficha'
import { apurar, bonusDoTeste, nomeDoTeste, respostas } from './historia'
import type { Pedido, PersonagemDaMesa, Registro, Votacao } from './tipos'

const votacao: Votacao = { id: 'v1', pergunta: '?', opcoes: [{ id: 'a', texto: 'A' }, { id: 'b', texto: 'B' }], aberta: true, vencedora: null }
const voto = (uid: string, opcao: string, v = 'v1') => ({ uid, opcao, votacao: v })

test('apura só os votos desta votação e de opções que existem', () => {
  expect(apurar(votacao, [voto('lia', 'a'), voto('rui', 'a'), voto('zeca', 'b'), voto('velho', 'b', 'v0'), voto('x', 'nada')])).toEqual({
    votos: { a: ['lia', 'rui'], b: ['zeca'] }, total: 3, naFrente: ['a'],
  })
})

test('empate e urna vazia', () => {
  expect(apurar(votacao, [voto('lia', 'a'), voto('rui', 'b')]).naFrente).toEqual(['a', 'b'])
  expect(apurar(votacao, [])).toEqual({ votos: { a: [], b: [] }, total: 0, naFrente: [] })
})

const heroi = (id: string, classe: 'ladino' | 'guerreiro', dono: string | null = id): PersonagemDaMesa => ({ ...criarPersonagem({ nome: id, classe, especie: 'anao' }), id, dono })
const pedido: Pedido = { id: 'p1', titulo: 'Ouvir', teste: { de: 'pericia', id: 'furtividade' }, para: ['lia', 'rui'], cd: null, vantagem: 'normal' }
const rolagem = (autor: string, valor: number, id = 'p1') => ({ id: `${autor}${valor}`, autor, pedido: id, valor, texto: '', d20: [valor] }) as unknown as Registro

test('respostas: só quem foi chamado, com a primeira rolagem de cada um', () => {
  const grupo = [heroi('lia', 'ladino'), heroi('rui', 'guerreiro'), heroi('zeca', 'ladino')]
  // O registro vem do mais novo para o mais antigo: rolar de novo não troca o resultado.
  const r = respostas(pedido, [rolagem('lia', 20), rolagem('lia', 9), rolagem('zeca', 15), rolagem('rui', 3, 'p0')], grupo, 10)
  expect(r.map((x) => [x.heroi.id, x.rolagem?.valor ?? null, x.passou])).toEqual([['lia', 9, false], ['rui', null, null]])
  expect(respostas(pedido, [rolagem('lia', 10)], grupo, 10)[0]!.passou).toBe(true)
  expect(respostas(pedido, [rolagem('lia', 10)], grupo, null)[0]!.passou).toBeNull()
})

test('bônus e nome de cada tipo de teste', () => {
  const f = calcularFicha(heroi('lia', 'ladino'))
  expect(bonusDoTeste(f, { de: 'pericia', id: 'furtividade' })).toBe(7)
  expect(bonusDoTeste(f, { de: 'atributo', id: 'des' })).toBe(3)
  expect(bonusDoTeste(f, { de: 'resistencia', id: 'des' })).toBe(5)
  expect(nomeDoTeste({ de: 'pericia', id: 'percepcao' })).toBe('Percepção')
  expect(nomeDoTeste({ de: 'atributo', id: 'for' })).toBe('Força')
  expect(nomeDoTeste({ de: 'resistencia', id: 'sab' })).toBe('Resistência de Sabedoria')
})
