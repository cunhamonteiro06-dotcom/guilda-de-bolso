import urlDaVila from './folhas/vila.webp'
import { VILA } from './folhas/vila'
import { espelhar, novaTela, recolorir, type Quadro } from './pixel'

export type NomeDaVila = keyof typeof VILA
export type Folha = Record<NomeDaVila, Quadro[]>

const PLANTAS = new Set<NomeDaVila>([
  'samauma', 'castanheira', 'araucaria', 'jatoba', 'arvore', 'ipe', 'jabuticabeira', 'cajueiro',
  'samambaia', 'moita', 'tronco', 'capimdourado', 'rocha', 'bromelia', 'capim', 'cipo', 'taboa',
])

/** As folhas que pegam luz clareiam mais que a sombra. */
const clarear = (q: Quadro) =>
  recolorir(q, (r, g, b) => {
    const l = r * 0.3 + g * 0.55 + b * 0.15
    const k = 1.16 + Math.min(1, l / 110) * 0.34
    return [(l + (r - l) * 1.1) * k + 3, (l + (g - l) * 1.1) * k + 5, (l + (b - l) * 1.1) * k * 0.97 + 5]
  })

let pedido: Promise<Folha> | undefined

/** Baixa e recorta a folha uma vez só. Cada planta ganha também a versão espelhada. */
export function carregarVila(): Promise<Folha> {
  pedido ??= (async () => {
    const img = new Image()
    img.src = urlDaVila
    await img.decode()
    const folha = {} as Folha
    for (const nome of Object.keys(VILA) as NomeDaVila[]) {
      const quadros = VILA[nome].map(([x, y, l, a, ox, oy]) => {
        const [c, g] = novaTela(l!, a!)
        g.drawImage(img, x!, y!, l!, a!, 0, 0, l!, a!)
        return { c, ox: ox!, oy: oy! }
      })
      folha[nome] = PLANTAS.has(nome) ? quadros.map(clarear).flatMap((q) => [q, espelhar(q)]) : quadros
    }
    return folha
  })()
  // Uma falha de rede não pode ficar guardada: a próxima tela tenta de novo.
  pedido.catch(() => (pedido = undefined))
  return pedido
}
