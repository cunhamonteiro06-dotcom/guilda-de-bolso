/** Sorteia um número de 1 até `lados`. */
export type Sorteio = (lados: number) => number
export type Vantagem = 'normal' | 'vantagem' | 'desvantagem'

/** Sorteio de verdade, sem viés, para usar na mesa. */
export const sortear: Sorteio = (lados) => {
  const teto = Math.floor(2 ** 32 / lados) * lados
  const caixa = new Uint32Array(1)
  do crypto.getRandomValues(caixa)
  while (caixa[0]! >= teto)
  return (caixa[0]! % lados) + 1
}

/** Entrega os valores na ordem dada. Serve para os testes e para aplicar dados que o jogador já rolou. */
export function sorteioFixo(valores: number[]): Sorteio {
  const fila = [...valores]
  return (lados) => {
    const v = fila.shift()
    if (v === undefined) throw new Error(`Faltou um valor para o d${lados}`)
    if (v < 1 || v > lados) throw new Error(`${v} não existe em um d${lados}`)
    return v
  }
}

export interface Dados {
  qtd: number
  lados: number
  bonus: number
}

/** Lê "2d6+3", "1d4" ou um número puro. */
export function lerDados(texto: string): Dados {
  const so = /^-?\d+$/.exec(texto)
  if (so) return { qtd: 0, lados: 0, bonus: Number(texto) }
  const m = /^(\d+)d(\d+)([+-]\d+)?$/.exec(texto)
  if (!m) throw new Error(`Não entendi os dados "${texto}"`)
  return { qtd: Number(m[1]), lados: Number(m[2]), bonus: Number(m[3] ?? 0) }
}

export interface Rolagem {
  dados: number[]
  bonus: number
  total: number
}

/** No crítico os dados dobram e o bônus não. O total nunca é negativo. */
export function rolar(texto: string, sortear: Sorteio, critico = false): Rolagem {
  const { qtd, lados, bonus } = lerDados(texto)
  const dados = Array.from({ length: critico ? qtd * 2 : qtd }, () => sortear(lados))
  return { dados, bonus, total: Math.max(0, dados.reduce((a, b) => a + b, bonus)) }
}

/** Uma vantagem e uma desvantagem se anulam, não importa quantas de cada. */
export function somarVantagens(...fontes: Vantagem[]): Vantagem {
  const boa = fontes.includes('vantagem')
  const ruim = fontes.includes('desvantagem')
  return boa === ruim ? 'normal' : boa ? 'vantagem' : 'desvantagem'
}

export interface D20 {
  dados: number[]
  valor: number
}

export function rolarD20(v: Vantagem, sortear: Sorteio): D20 {
  const dados = v === 'normal' ? [sortear(20)] : [sortear(20), sortear(20)]
  return { dados, valor: v === 'desvantagem' ? Math.min(...dados) : Math.max(...dados) }
}
