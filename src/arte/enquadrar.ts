import type { Camera } from './cena'
import { limitar } from './pixel'

/** Largura a partir da qual o texto fica ao lado da praça. Igual à do estilo.css. */
const TELA_LARGA = 800

/** Escolhe o tamanho do pixel e aponta a câmera para a fogueira (0, 0), livre do texto. */
export function enquadrar(larguraDaTela: number, alturaDaTela: number): Camera {
  const ponto = limitar(Math.floor(Math.min(larguraDaTela, alturaDaTela * 1.5) / 320), 2, 6)
  const largura = Math.ceil(larguraDaTela / ponto)
  const altura = Math.ceil(alturaDaTela / ponto)
  const larga = larguraDaTela >= TELA_LARGA
  return {
    largura,
    altura,
    x: larga ? Math.round(largura * -0.17) : 2,
    y: Math.round(altura * (larga ? -0.18 : 0.06)),
  }
}
