// Até onde esta pessoa foi no guia. Fica só no aparelho: se o navegador não guardar, vale
// enquanto a página estiver aberta, e ninguém fica preso repetindo lição.
export interface Progresso {
  /** Última lição aberta. */
  licao: string | null
  /** Lições com o treino feito. */
  treinadas: string[]
  pronto: boolean
}

const CHAVE = 'guilda-guia'
let memoria: Progresso | null = null

export function lerProgresso(): Progresso {
  if (memoria) return memoria
  let p: Partial<Record<keyof Progresso, unknown>> | null = null
  try {
    p = JSON.parse(localStorage.getItem(CHAVE) ?? 'null')
  } catch {
    // bloqueado ou estragado: começa do zero
  }
  const treinadas = Array.isArray(p?.treinadas) ? p.treinadas.filter((t) => typeof t === 'string') : []
  return { licao: typeof p?.licao === 'string' ? p.licao : null, treinadas, pronto: p?.pronto === true }
}

export function salvarProgresso(p: Progresso) {
  memoria = p
  try {
    localStorage.setItem(CHAVE, JSON.stringify(p))
  } catch {
    // sem armazenamento, fica na memória
  }
}
