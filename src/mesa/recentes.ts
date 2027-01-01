// As mesas abertas neste aparelho, para voltar com um toque. É só um atalho: se o navegador
// não guardar, a pessoa entra pelo código de novo.
export interface MesaRecente {
  codigo: string
  nome: string
  papel: 'mestre' | 'jogador'
}

const CHAVE = 'guilda-mesas'

export function lerRecentes(): MesaRecente[] {
  try {
    const l: unknown = JSON.parse(localStorage.getItem(CHAVE) ?? '[]')
    return Array.isArray(l) ? l.filter((m) => typeof m?.codigo === 'string' && typeof m?.nome === 'string') : []
  } catch {
    return []
  }
}

function salvar(l: MesaRecente[]) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(l.slice(0, 5)))
  } catch {
    // sem armazenamento, sem atalho
  }
}

export const lembrar = (m: MesaRecente) => salvar([m, ...lerRecentes().filter((x) => x.codigo !== m.codigo)])
export const esquecer = (codigo: string) => salvar(lerRecentes().filter((x) => x.codigo !== codigo))
