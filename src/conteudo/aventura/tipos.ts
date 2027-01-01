import type { Teste } from '../../mesa/tipos'
import type { IdDeLugar } from './lugares'

export interface TesteDaCena {
  titulo: string
  teste: Teste
  /** Dificuldade: 10 é fácil, 12 é comum, 15 é difícil. */
  cd: number
  passou: string
  falhou: string
}

export interface Saida {
  texto: string
  /** id da próxima cena. */
  vai: string
}

export interface CenaDaAventura {
  id: string
  ato: 1 | 2 | 3
  titulo: string
  lugar: IdDeLugar
  /** Em voz alta, um parágrafo por vez. */
  ler: string[]
  /** O que os jogadores veem escrito no celular. */
  objetivo: string
  /** O que só o mestre sabe. */
  mestre: string
  testes: TesteDaCena[]
  pessoas?: { nome: string; quem: string; fala: string }[]
  seJogadores: { se: string; entao: string }[]
  /** `quantos` é para grupos de 3, 4 e 5 heróis. */
  inimigos?: { monstro: string; quantos: [number, number, number]; quando: string; /** Começa escondido: o mestre revela na hora certa. */ oculto?: boolean }[]
  votacao?: { pergunta: string; opcoes: (Saida & { id: string })[] }
  seguir?: Saida[]
  /** Última cena: o que dizer para encerrar. */
  fim?: string
}

export interface Aventura {
  id: string
  titulo: string
  comeco: string
  cenas: CenaDaAventura[]
}
