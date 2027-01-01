import { lerDados, type Sorteio, type Vantagem } from '../regras/dados'
import { contar } from '../regras/testes'

/** Uma rolagem pronta: o que aparece na tela e o que vai para o registro da mesa. */
export interface Lancamento {
  tipo: 'teste' | 'ataque' | 'dano' | 'cura' | 'magia' | 'livre' | 'aviso'
  titulo: string
  texto: string
  valor: number | null
  d20: number[]
  destaque: 'critico' | 'falha' | null
}

export interface PedidoDeD20 {
  titulo: string
  bonus: number
  vantagem?: Vantagem
  /** O 1 é rolado de novo (pequenino). */
  sorte?: boolean
  tipo?: Lancamento['tipo']
}

export function lancarD20({ titulo, bonus, vantagem = 'normal', sorte = false, tipo = 'teste' }: PedidoDeD20, sortear: Sorteio): Lancamento {
  let aviso = ''
  const d20 = Array.from({ length: vantagem === 'normal' ? 1 : 2 }, () => {
    const n = sortear(20)
    if (n > 1 || !sorte) return n
    const novo = sortear(20)
    aviso = `Sorte: o 1 virou ${novo}. `
    return novo
  })
  const natural = vantagem === 'desvantagem' ? Math.min(...d20) : Math.max(...d20)
  const dois = d20.length > 1 ? `${d20.join(' e ')}, vale o ${vantagem === 'vantagem' ? 'maior' : 'menor'}: ` : ''
  return {
    tipo, titulo, d20,
    texto: aviso + dois + contar(natural, bonus),
    valor: natural + bonus,
    destaque: natural === 20 ? 'critico' : natural === 1 ? 'falha' : null,
  }
}

export interface PedidoDeDados {
  titulo: string
  /** "2d6+3" */
  dados: string
  critico?: boolean
  tipo?: Lancamento['tipo']
}

export function lancarDados({ titulo, dados, critico = false, tipo = 'livre' }: PedidoDeDados, sortear: Sorteio): Lancamento {
  const { qtd, lados, bonus } = lerDados(dados)
  const rolados = Array.from({ length: critico ? qtd * 2 : qtd }, () => sortear(lados))
  const valor = Math.max(0, rolados.reduce((a, b) => a + b, bonus))
  const mais = bonus ? ` ${bonus > 0 ? '+' : '−'} ${Math.abs(bonus)}` : ''
  const conta = rolados.join(' + ') + mais
  return { tipo, titulo, d20: [], destaque: null, valor, texto: conta === String(valor) ? conta : `${conta} = ${valor}` }
}
