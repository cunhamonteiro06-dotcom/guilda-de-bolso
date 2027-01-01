import type { Acao, Combatente } from './combate-tipos'
import { Recusa, type Cena } from './motor'

export function lancarMagia(_s: Cena, _eu: Combatente, _a: Extract<Acao, { t: 'magia' }>) {
  throw new Recusa('Magia desconhecida.')
}
