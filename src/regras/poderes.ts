import type { Acao, Combatente } from './combate-tipos'
import { Recusa, type Cena } from './motor'

export function usarHabilidade(_s: Cena, _eu: Combatente, _a: Extract<Acao, { t: 'habilidade' }>) {
  throw new Recusa('Habilidade desconhecida.')
}
