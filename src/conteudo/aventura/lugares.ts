/** Os lugares que têm ilustração. O desenho de cada um fica em src/arte/lugares. */
export const LUGARES = {
  praca: { nome: 'Praça da vila', descricao: 'Praça de uma vila à noite, com uma fogueira no centro e a torre do sino vazia ao fundo.' },
  torre: { nome: 'Torre por dentro', descricao: 'Interior de uma torre de pedra. Uma corda cortada pende do teto e a luz da lua entra por uma fresta.' },
  cemiterio: { nome: 'Cemitério', descricao: 'Cemitério à noite, coberto de névoa, com lápides tortas e covas abertas.' },
  trilha: { nome: 'Trilha na mata', descricao: 'Trilha estreita na mata fechada, à noite, entre árvores enormes.' },
} as const

export type IdDeLugar = keyof typeof LUGARES
