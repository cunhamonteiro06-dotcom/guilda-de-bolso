export const modificador = (atributo: number) => Math.floor((atributo - 10) / 2)

/** "14 + 3 = 17": a conta do jeito que se fala na mesa. */
export function contar(d20: number, bonus: number): string {
  if (bonus === 0) return String(d20)
  return `${d20} ${bonus > 0 ? '+' : '−'} ${Math.abs(bonus)} = ${d20 + bonus}`
}

export function resolverTeste({ d20, bonus, cd }: { d20: number; bonus: number; cd: number }) {
  const total = d20 + bonus
  return { total, passou: total >= cd, conta: contar(d20, bonus) }
}
