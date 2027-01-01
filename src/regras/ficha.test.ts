import { expect, test } from 'vitest'
import { criarPersonagem, subirDeNivel } from '../conteudo/criar'
import { calcularFicha } from './ficha'

const criar = (classe: Parameters<typeof criarPersonagem>[0]['classe'], especie: Parameters<typeof criarPersonagem>[0]['especie'] = 'elfo', nivel: 1 | 2 | 3 = 1) => {
  let p = criarPersonagem({ nome: 'Teste', classe, especie })
  while (p.nivel < nivel) p = subirDeNivel(p)
  return p
}
const ficha = (...a: Parameters<typeof criar>) => calcularFicha(criar(...a))

// PV: dado cheio + Con no nível 1; depois a média arredondada para cima + Con.
test.each([
  ['guerreiro', [12, 20, 28]],
  ['ladino', [10, 17, 24]],
  ['clerigo', [10, 17, 24]],
  ['mago', [8, 14, 20]],
] as const)('pontos de vida de %s nos níveis 1, 2 e 3', (classe, pv) => {
  expect([1, 2, 3].map((n) => ficha(classe, 'elfo', n as 1 | 2 | 3).pvMax)).toEqual(pv)
})

test('anão tem 1 ponto de vida a mais por nível', () => {
  expect(ficha('guerreiro', 'anao', 1).pvMax).toBe(13)
  expect(ficha('guerreiro', 'anao', 3).pvMax).toBe(31)
})

test('classe de armadura de cada classe', () => {
  expect(ficha('guerreiro').ca).toBe(19) // cota de malha 16 + escudo 2 + estilo defensivo 1
  expect(ficha('ladino').ca).toBe(14) // couro 11 + Des 3
  expect(ficha('clerigo').ca).toBe(15) // camisão 13 + Des 0 + escudo 2
  expect(ficha('mago').ca).toBe(12) // 10 + Des 2
})

test('armadura média limita a Destreza a 2', () => {
  const p = criar('clerigo')
  expect(calcularFicha({ ...p, atributos: { ...p.atributos, des: 18 } }).ca).toBe(17)
})

test('ataques: bônus de acerto e dano', () => {
  expect(ficha('guerreiro').ataques).toContainEqual(
    expect.objectContaining({ id: 'espada-longa', bonus: 5, dano: '1d8+3', tipo: 'cortante', alcance: 1 }),
  )
  // Acuidade usa o melhor entre Força e Destreza.
  expect(ficha('ladino').ataques).toContainEqual(expect.objectContaining({ id: 'espada-curta', bonus: 5, dano: '1d6+3' }))
  expect(ficha('ladino').ataques).toContainEqual(
    expect.objectContaining({ id: 'arco-curto', distancia: true, alcance: 16, longo: 64 }),
  )
  expect(ficha('mago').ataques).toContainEqual(expect.objectContaining({ id: 'cajado', bonus: 1, dano: '1d6-1' }))
})

test('perícias: proficiência soma 2, especialização soma 4', () => {
  const f = ficha('ladino')
  expect(f.pericias.furtividade).toBe(7)
  expect(f.pericias.acrobacia).toBe(5)
  expect(f.pericias.arcanismo).toBe(1)
  expect(ficha('guerreiro').pericias.atletismo).toBe(5)
})

test('o elfo treina Percepção e o humano ganha uma perícia a mais', () => {
  expect(ficha('mago', 'elfo').pericias.percepcao).toBe(3)
  expect(criar('mago', 'humano').pericias.length).toBe(criar('mago', 'anao').pericias.length + 1)
})

test('resistências (salvaguardas) treinadas de cada classe', () => {
  const f = ficha('guerreiro')
  expect(f.salvaguardas).toMatchObject({ for: 5, con: 4, des: 1, sab: 1 })
  expect(ficha('mago').salvaguardas).toMatchObject({ int: 5, sab: 3, con: 2 })
})

test('conjuração: dificuldade 13 e ataque +5 com atributo 17', () => {
  expect(ficha('mago').conjuracao).toEqual({ atributo: 'int', mod: 3, cd: 13, ataque: 5 })
  expect(ficha('clerigo').conjuracao).toEqual({ atributo: 'sab', mod: 3, cd: 13, ataque: 5 })
  expect(ficha('guerreiro').conjuracao).toBeUndefined()
})

test('espaços de magia por nível', () => {
  expect([1, 2, 3].map((n) => ficha('mago', 'elfo', n as 1 | 2 | 3).espacosMax)).toEqual([[2, 0], [3, 0], [4, 2]])
  expect(ficha('ladino').espacosMax).toEqual([0, 0])
})

test('subir de nível aumenta os pontos de vida atuais junto e libera magias', () => {
  const ferido = { ...criar('mago'), pv: 3 }
  const depois = subirDeNivel(ferido)
  expect(depois.pv).toBe(9) // ganhou 6, continua ferido
  expect(depois.espacos).toEqual([3, 0])
  expect(calcularFicha(depois).magias).toContain('onda-trovejante')
  expect(calcularFicha(ferido).magias).not.toContain('onda-trovejante')
})

test('nível 3 é o máximo desta versão', () => {
  const p = criar('ladino', 'elfo', 3)
  expect(subirDeNivel(p)).toBe(p)
})
