/** Como falar de alguém. */
export type Trata = 'ele' | 'ela'

/** "está pres{o}" vira "está preso" ou "está presa". */
export const concordar = (texto: string, trata: Trata) => texto.replaceAll('{o}', trata === 'ela' ? 'a' : 'o')
