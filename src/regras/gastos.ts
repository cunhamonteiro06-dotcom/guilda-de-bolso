import { Recusa, type Cena } from './motor'

export function gastarAcao(s: Cena) {
  if (!s.c.turno.acao) throw new Recusa('Você já usou sua ação neste turno.')
  s.c.turno.acao = false
}

export function gastarBonus(s: Cena) {
  if (!s.c.turno.bonus) throw new Recusa('Você já usou sua ação bônus neste turno.')
  s.c.turno.bonus = false
}
