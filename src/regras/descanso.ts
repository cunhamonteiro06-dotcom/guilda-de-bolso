import { descansado } from '../conteudo/criar'
import { habilidade } from '../conteudo/habilidades'
import type { Combatente } from './combate-tipos'
import { calcularFicha } from './ficha'
import type { Personagem } from './tipos'

/**
 * Curto: metade da vida e parte dos usos. Longo: tudo.
 * A regra original gasta dados de vida no descanso curto; aqui é metade, para não ter mais um número na ficha.
 */
export function descansar(p: Personagem, tipo: 'curto' | 'longo'): Personagem {
  if (tipo === 'longo') return descansado(p)
  const f = calcularFicha(p)
  const usos = { ...p.usos }
  for (const [id, max] of Object.entries(f.usosMax)) usos[id] = Math.min(max, (usos[id] ?? 0) + (habilidade(id).voltaNoCurto ?? 0))

  const espacos: [number, number] = [...p.espacos]
  if (usos['recuperacao-arcana']) {
    // Recupera círculos que somem até metade do nível, começando pelo mais forte.
    let resta = Math.ceil(p.nivel / 2)
    for (const circulo of [2, 1] as const) {
      while (resta >= circulo && espacos[circulo - 1]! < f.espacosMax[circulo - 1]!) {
        espacos[circulo - 1]!++
        resta -= circulo
      }
    }
    if (resta < Math.ceil(p.nivel / 2)) usos['recuperacao-arcana']--
  }
  return { ...p, pv: Math.min(f.pvMax, p.pv + Math.ceil(f.pvMax / 2)), espacos, usos }
}

/** Traz de volta para a ficha o que mudou na luta. */
export function voltarDoCombate(p: Personagem, c: Combatente): Personagem {
  return { ...p, pv: Math.min(c.pv, calcularFicha(p).pvMax), espacos: [...c.espacos], usos: { ...c.usos }, pocoes: c.pocoes }
}
