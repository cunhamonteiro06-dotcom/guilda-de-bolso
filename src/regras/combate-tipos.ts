import type { Trata } from './concordancia'
import type { Ataque, Atributo, Classe, Conjuracao, PorAtributo, TipoDeDano, Visual } from './tipos'

// Tudo aqui é texto, número, lista ou objeto simples: vai e volta do banco sem conversão.

export interface Ponto {
  x: number
  y: number
}

export interface Mapa {
  largura: number
  altura: number
  /** Não passa e não deixa ver. */
  parede(x: number, y: number): boolean
  /** Não passa, mas dá para ver e atirar por cima. */
  baixo?(x: number, y: number): boolean
}

export type Condicao =
  | 'caido' | 'amedrontado' | 'contido' | 'envenenado' | 'paralisado' | 'incapacitado' | 'inconsciente' | 'escondido'

export type EfeitoDeMagia =
  | 'bencao' | 'escudo-da-fe' | 'armadura-arcana' | 'auxilio' | 'orientacao' | 'guiado' | 'lento' | 'esquiva' | 'mira' | 'inspirado' | 'arma-espiritual'

/** Uma condição ou um efeito em cima de alguém. */
export interface Marca {
  id: Condicao | EfeitoDeMagia
  /** Quem causou. */
  de?: string
  /** Some quando quem causou perde a concentração. */
  concentracao?: boolean
  /** Some quando `quem` chegar ao início ou ao fim do turno pela enésima vez. */
  prazo?: { quem: string; momento: 'inicio' | 'fim'; faltam: number }
  /** No fim do próprio turno, tenta se livrar. Se falhar e houver `vira`, piora. */
  repete?: { atributo: Atributo; cd: number; vira?: Condicao }
  /** Some quando a pessoa leva dano. */
  saiComDano?: boolean
}

export type TipoDeCriatura = 'humanoide' | 'morto-vivo' | 'fera' | 'gigante'
export type Traco = 'tatica-de-bando' | 'fortitude-morta-viva' | 'nao-dorme' | 'sorte' | 'coragem' | 'resistencia-ana'

/** Como desenhar. */
export type Figura = { de: 'heroi'; classe: Classe; visual: Visual } | { de: 'monstro'; id: string }

export interface Combatente {
  id: string
  figura: Figura
  nome: string
  trata: Trata
  lado: 'herois' | 'monstros'
  tipo: TipoDeCriatura
  x: number
  y: number
  pv: number
  pvMax: number
  morto: boolean
  /** Só para heróis com 0 de vida. */
  morte?: { sucessos: number; falhas: number; estavel: boolean }
  ca: number
  nivel: number
  modificadores: PorAtributo
  salvaguardas: PorAtributo
  furtividade: number
  medicina: number
  iniciativa: number
  deslocamento: number
  ataques: Ataque[]
  ataquesPorAcao: number
  /** Menor valor do d20 que já é crítico. */
  critico: number
  /** Dados do Ataque furtivo, para quem tem. */
  furtivo?: string
  conjuracao?: Conjuracao
  magias: string[]
  espacos: [number, number]
  habilidades: string[]
  usos: Record<string, number>
  tracos: Traco[]
  resiste: TipoDeDano[]
  imune: TipoDeDano[]
  vulneravel: TipoDeDano[]
  imuneACondicao: Condicao[]
  marcas: Marca[]
  concentracao?: string
  pocoes: number
  /** Ainda não apareceu: não joga nem é alvo até o mestre revelar. */
  oculto?: boolean
  /** O que dá para ver do estado de um monstro, no lugar dos números. */
  situacao?: 'inteiro' | 'ferido' | 'grave'
}

export interface Turno {
  acao: boolean
  bonus: boolean
  /** Quadrados que ainda dá para andar. */
  movimento: number
  andou: boolean
  /** Ataques que sobram da ação já começada. */
  ataques: number
  /** O Ataque furtivo ainda está disponível neste turno. */
  furtivo: boolean
  /** Já gastou um espaço de magia neste turno. */
  espacoGasto: boolean
  /** Está caído e ainda não rolou o teste contra a morte. */
  devendoTeste: boolean
}

export interface Combate {
  rodada: number
  /** Posição em `ordem` de quem está jogando. */
  vez: number
  ordem: string[]
  combatentes: Record<string, Combatente>
  turno: Turno
  fim?: 'herois' | 'monstros'
}

export type Acao =
  | { t: 'mover'; autor: string; para: Ponto }
  | { t: 'atacar'; autor: string; alvo: string; ataque: string }
  | { t: 'magia'; autor: string; magia: string; circulo: 0 | 1 | 2; alvos?: string[]; ponto?: Ponto }
  | { t: 'habilidade'; autor: string; habilidade: string; opcao?: string; alvos?: string[] }
  | { t: 'correr' | 'esconder'; autor: string; bonus?: boolean }
  | { t: 'esquivar' | 'levantar' | 'morte' | 'passar'; autor: string }
  | { t: 'pocao' | 'estabilizar'; autor: string; alvo: string }

export interface Evento {
  t: 'ataque' | 'dano' | 'cura' | 'teste' | 'marca' | 'queda' | 'morte' | 'turno' | 'acao' | 'fim'
  texto: string
  autor?: string
  alvo?: string
  valor?: number
  /** Os d20 rolados, para a animação na tela. */
  d20?: number[]
  acertou?: boolean
  critico?: boolean
}

export type Resultado = { ok: true; combate: Combate; eventos: Evento[] } | { ok: false; motivo: string }
