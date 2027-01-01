// Atalhos só para os testes: montam uma luta pequena com posições e dados conhecidos.
import { criarPersonagem, subirDeNivel } from '../conteudo/criar'
import { monstro } from '../conteudo/monstros'
import { combatenteDoHeroi, combatenteDoMonstro, iniciarCombate } from './combate'
import type { Combate, Combatente, Mapa } from './combate-tipos'
import { sorteioFixo } from './dados'
import type { Classe, Especie, Nivel } from './tipos'

export const CAMPO: Mapa = { largura: 30, altura: 12, parede: () => false }

export function heroi(classe: Classe, x: number, y: number, { nivel = 1, especie = 'anao', id = classe }: { nivel?: Nivel; especie?: Especie; id?: string } = {}): Combatente {
  let p = criarPersonagem({ nome: id, classe, especie })
  while (p.nivel < nivel) p = subirDeNivel(p)
  return combatenteDoHeroi(id, p, { x, y })
}

export const inimigo = (tipo: string, x: number, y: number, id = tipo): Combatente => combatenteDoMonstro(id, monstro(tipo), { x, y })

/** Começa a luta na ordem em que os combatentes foram passados. */
export function luta(...quem: Combatente[]): Combate {
  const rolagens = quem.map((_, i) => 20 - i)
  const c = iniciarCombate(quem.map((q) => ({ ...q, iniciativa: 0 })), sorteioFixo(rolagens))
  return c
}

export const comPv = (c: Combate, id: string, pv: number): Combate => ({
  ...c,
  combatentes: { ...c.combatentes, [id]: { ...c.combatentes[id]!, pv } },
})
