import { calcularFicha } from '../regras/ficha'
import type { Trata } from '../regras/concordancia'
import type { Classe, Especie, Nivel, Personagem, Visual } from '../regras/tipos'
import { CLASSES, ESPECIES } from './classes'

export interface Escolhas {
  nome: string
  classe: Classe
  especie: Especie
  visual?: Visual
  trata?: Trata
  historia?: string
}

/** Enche a vida, as magias e os usos até o máximo da ficha. */
export function descansado(p: Personagem): Personagem {
  const f = calcularFicha(p)
  return { ...p, pv: f.pvMax, espacos: [...f.espacosMax], usos: { ...f.usosMax } }
}

/** O herói em 3 escolhas: espécie, classe e nome. O resto vem pronto da classe. */
export function criarPersonagem({ nome, classe, especie, visual = { pele: 0, cabelo: 1, cor: 0, barba: false }, trata = 'ele', historia = '' }: Escolhas): Personagem {
  const c = CLASSES[classe]
  return descansado({
    nome: nome.trim(),
    classe,
    especie,
    nivel: 1,
    atributos: { ...c.atributos },
    pericias: [...new Set([...c.pericias, ...ESPECIES[especie].pericias])],
    especialidades: [...c.especialidades],
    armas: [...c.armas],
    armadura: c.armadura,
    escudo: c.escudo,
    visual,
    trata,
    historia,
    pv: 0,
    espacos: [0, 0],
    usos: {},
    pocoes: 1,
  })
}

/** Sobe um nível. O que o nível traz de novo já vem disponível; o que estava gasto continua gasto. */
export function subirDeNivel(p: Personagem): Personagem {
  if (p.nivel === 3) return p
  const antes = calcularFicha(p)
  const novo = { ...p, nivel: (p.nivel + 1) as Nivel }
  const depois = calcularFicha(novo)
  const usos = { ...p.usos }
  for (const [id, max] of Object.entries(depois.usosMax)) usos[id] = (usos[id] ?? 0) + max - (antes.usosMax[id] ?? 0)
  return {
    ...novo,
    pv: p.pv + depois.pvMax - antes.pvMax,
    espacos: [p.espacos[0] + depois.espacosMax[0] - antes.espacosMax[0], p.espacos[1] + depois.espacosMax[1] - antes.espacosMax[1]],
    usos,
  }
}

/** "Maga elfa", "Guerreiro anão". */
export const tituloDe = ({ classe, especie, trata }: Pick<Personagem, 'classe' | 'especie' | 'trata'>) =>
  trata === 'ela' ? `${CLASSES[classe].nomeDela} ${ESPECIES[especie].nomeDela.toLowerCase()}` : `${CLASSES[classe].nome} ${ESPECIES[especie].nome.toLowerCase()}`
