import type { IdDeLugar } from '../conteudo/aventura/lugares'
import type { Vantagem } from '../regras/dados'
import type { Atributo, Pericia, Personagem } from '../regras/tipos'
import type { Acao } from '../regras/combate-tipos'
import type { LutaGuardada, LutaPublica } from './arbitro'
import type { Lancamento } from './lancamento'

export interface Jogador {
  uid: string
  nome: string
  removido: boolean
}

export interface PersonagemDaMesa extends Personagem {
  id: string
  /** uid de quem joga com ele. Sem dono, o mestre pode entregar a alguém. */
  dono: string | null
}

export interface Registro extends Lancamento {
  id: string
  autor: string
  nome: string
  em: Date
  /** A qual pedido do mestre esta rolagem responde. */
  pedido?: string
}

export type Teste = { de: 'pericia'; id: Pericia } | { de: 'atributo' | 'resistencia'; id: Atributo }

/** Um teste que o mestre pediu. */
export interface Pedido {
  id: string
  titulo: string
  teste: Teste
  /** ids dos heróis chamados. */
  para: string[]
  /** Só vem preenchida se o mestre quis mostrar. */
  cd: number | null
  vantagem: Vantagem
}

export interface Votacao {
  id: string
  pergunta: string
  opcoes: { id: string; texto: string }[]
  aberta: boolean
  vencedora: string | null
}

export interface Voto {
  uid: string
  votacao: string
  opcao: string
}

/** O que todos da mesa veem acontecendo. */
export interface Agora {
  cena: { id: string; titulo: string; lugar: IdDeLugar; objetivo: string } | null
  pedido: Pedido | null
  votacao: Votacao | null
}

/** O andamento, só para o mestre. */
export interface Historia {
  cena: string | null
  vistas: string[]
  /** O que o grupo decidiu em cada votação: pergunta > opção. */
  escolhas: Record<string, string>
  /** A dificuldade do pedido aberto. */
  cd: number | null
  notas: string
}

/** O que um jogador pediu para fazer na luta. Some da fila quando é feito. */
export interface PedidoDeAcao {
  id: string
  autor: string
  acao: Acao
  estado: 'pendente' | 'recusada'
  motivo: string | null
}

export interface MesaAberta {
  estado: 'dentro'
  codigo: string
  uid: string
  papel: 'mestre' | 'jogador'
  nome: string
  trancada: boolean
  /** Só o mestre recebe. */
  chave: string | null
  jogadores: Jogador[]
  personagens: PersonagemDaMesa[]
  registro: Registro[]
  agora: Agora
  votos: Voto[]
  historia: Historia
  /** Falso quando o banco ainda está com regras antigas: a mesa funciona, mas sem a história. */
  temHistoria: boolean
  /** A luta em andamento, como todos veem. */
  luta: LutaPublica | null
  /** A luta inteira: só o mestre recebe. */
  lutaCompleta: LutaGuardada | null
  /** O jogador recebe os próprios pedidos; o mestre, a fila. */
  pedidos: PedidoDeAcao[]
  /** Falso quando o banco ainda não tem as regras do combate. */
  temLuta: boolean
  /** As listas já chegaram do servidor. */
  completa: boolean
}

export type Mesa =
  | { estado: 'carregando' }
  | { estado: 'inexistente' }
  | { estado: 'erro'; motivo: string }
  | { estado: 'fora'; nome: string; trancada: boolean }
  | { estado: 'removido'; nome: string }
  | MesaAberta
