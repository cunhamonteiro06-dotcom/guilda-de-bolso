import type { Nivel } from '../regras/tipos'

export interface Habilidade {
  nome: string
  resumo: string
  /** Como se usa. Sem isso, funciona sozinha. */
  tempo?: 'acao' | 'bonus' | 'livre' | 'descanso'
  usos?: (nivel: Nivel) => number
  /** Quanto volta em um descanso curto. No longo volta tudo. */
  voltaNoCurto?: number
}

export const HABILIDADES = {
  'estilo-defensivo': { nome: 'Estilo defensivo', resumo: '+1 na armadura enquanto usa uma.' },
  'retomar-o-folego': {
    nome: 'Retomar o fôlego', resumo: 'Recupera 1d10 + seu nível em pontos de vida.', tempo: 'bonus', usos: () => 2, voltaNoCurto: 1,
  },
  'surto-de-acao': { nome: 'Surto de ação', resumo: 'Ganha mais uma ação neste turno.', tempo: 'livre', usos: () => 1, voltaNoCurto: 1 },
  'critico-aprimorado': { nome: 'Crítico aprimorado', resumo: 'Seus ataques são críticos com 19 ou 20 no dado.' },
  'ataque-furtivo': {
    nome: 'Ataque furtivo', resumo: 'Uma vez por turno, dano extra se tiver vantagem ou um amigo colado no alvo.',
  },
  'acao-ardilosa': { nome: 'Ação ardilosa', resumo: 'Correr ou se esconder gastando só a ação bônus.' },
  'mira-firme': { nome: 'Mira firme', resumo: 'Fica parado neste turno e ataca com vantagem.', tempo: 'bonus' },
  'canalizar-divindade': {
    nome: 'Canalizar divindade', resumo: 'Cura ou fere com luz, ou espanta mortos-vivos.', tempo: 'acao', usos: () => 2, voltaNoCurto: 1,
  },
  'discipulo-da-vida': { nome: 'Discípulo da vida', resumo: 'Suas magias de cura recuperam 2 + o círculo a mais.' },
  'recuperacao-arcana': {
    nome: 'Recuperação arcana', resumo: 'Uma vez por dia, recupera espaços de magia no descanso curto.', tempo: 'descanso', usos: () => 1,
  },
  'truque-potente': { nome: 'Truque potente', resumo: 'Seus truques de dano causam metade mesmo quando erram.' },
  inspiracao: { nome: 'Inspiração', resumo: 'Uma vez por dia, a próxima rolagem tem vantagem.', tempo: 'livre', usos: () => 1 },
  'visao-no-escuro': { nome: 'Visão no escuro', resumo: 'Enxerga no escuro até 18 metros.' },
  'nao-dorme': { nome: 'Transe élfico', resumo: 'Magias não fazem você dormir.' },
  'resistencia-ana': { nome: 'Resistência anã', resumo: 'Metade do dano de veneno e vantagem para resistir a ele.' },
  sorte: { nome: 'Sorte', resumo: 'Quando tira 1 no d20, rola de novo.' },
  coragem: { nome: 'Coragem', resumo: 'Vantagem para não ficar amedrontado.' },
} satisfies Record<string, Habilidade>

export type IdDeHabilidade = keyof typeof HABILIDADES

export const habilidade = (id: string): Habilidade => {
  const h = (HABILIDADES as Record<string, Habilidade>)[id]
  if (!h) throw new Error(`Habilidade desconhecida: ${id}`)
  return h
}
