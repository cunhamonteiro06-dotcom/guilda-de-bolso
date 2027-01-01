import type { Personagem } from '../regras/tipos'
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
