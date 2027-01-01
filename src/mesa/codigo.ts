import { sortear } from '../regras/dados'

// Sem I, L e O: na voz e na letra de mão eles viram 1 e 0.
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ'
const letras = (n: number) => Array.from({ length: n }, () => LETRAS[sortear(LETRAS.length) - 1]).join('')

export const gerarCodigo = () => letras(6)
export const gerarChave = () => `${letras(4)}-${letras(4)}-${letras(4)}`

/** Aceita minúsculas, espaços, hífen e até o link inteiro colado. */
export function lerCodigo(texto: string): string | null {
  const s = texto.split('/mesa/').pop()!.replace(/[\s-]/g, '').toUpperCase()
  return s.length === 6 && [...s].every((l) => LETRAS.includes(l)) ? s : null
}

export function lerChave(texto: string): string | null {
  const s = texto.replace(/[\s-]/g, '').toUpperCase()
  return s.length === 12 && [...s].every((l) => LETRAS.includes(l)) ? s.match(/.{4}/g)!.join('-') : null
}
