import type { Atributo, Classe, Especie, Nivel, Pericia, PorAtributo } from '../regras/tipos'

export interface DadosDaClasse {
  nome: string
  nomeDela: string
  /** Uma frase para quem nunca jogou escolher. */
  resumo: string
  dadoDeVida: number
  salvaguardas: [Atributo, Atributo]
  atributos: PorAtributo
  pericias: Pericia[]
  especialidades: Pericia[]
  armas: string[]
  armadura: string | null
  escudo: boolean
  conjura?: Atributo
  /** Do nível 1 ao 3. Cada lista soma com as anteriores. */
  habilidades: [string[], string[], string[]]
  magias: [string[], string[], string[]]
}

export const ESPACOS: Record<Nivel, [number, number]> = { 1: [2, 0], 2: [3, 0], 3: [4, 2] }

// Os atributos são o conjunto padrão (15, 14, 13, 12, 10, 8), já com +2 e +1.
export const CLASSES: Record<Classe, DadosDaClasse> = {
  guerreiro: {
    nome: 'Guerreiro',
    nomeDela: 'Guerreira',
    resumo: 'Vai na frente, aguenta pancada e bate forte. O mais simples de jogar.',
    dadoDeVida: 10,
    salvaguardas: ['for', 'con'],
    atributos: { for: 17, des: 13, con: 15, int: 8, sab: 12, car: 10 },
    pericias: ['atletismo', 'intimidacao'],
    especialidades: [],
    armas: ['espada-longa', 'azagaia'],
    armadura: 'cota-de-malha',
    escudo: true,
    habilidades: [['estilo-defensivo', 'retomar-o-folego'], ['surto-de-acao'], ['critico-aprimorado']],
    magias: [[], [], []],
  },
  ladino: {
    nome: 'Ladino',
    nomeDela: 'Ladina',
    resumo: 'Esconde-se, abre fechaduras e acerta onde dói. Para quem gosta de ser esperto.',
    dadoDeVida: 8,
    salvaguardas: ['des', 'int'],
    atributos: { for: 8, des: 17, con: 15, int: 13, sab: 12, car: 10 },
    pericias: ['acrobacia', 'furtividade', 'prestidigitacao', 'investigacao'],
    especialidades: ['furtividade', 'prestidigitacao'],
    armas: ['espada-curta', 'arco-curto', 'adaga'],
    armadura: 'couro',
    escudo: false,
    habilidades: [['ataque-furtivo'], ['acao-ardilosa'], ['mira-firme']],
    magias: [[], [], []],
  },
  clerigo: {
    nome: 'Clérigo',
    nomeDela: 'Clériga',
    resumo: 'Cura os amigos e queima os mortos-vivos com luz sagrada.',
    dadoDeVida: 8,
    salvaguardas: ['sab', 'car'],
    atributos: { for: 14, des: 10, con: 14, int: 8, sab: 17, car: 12 },
    pericias: ['medicina', 'religiao'],
    especialidades: [],
    armas: ['maca'],
    armadura: 'camisao',
    escudo: true,
    conjura: 'sab',
    habilidades: [[], ['canalizar-divindade'], ['discipulo-da-vida']],
    magias: [
      ['chama-sagrada', 'orientacao', 'luz', 'curar-ferimentos', 'palavra-curativa', 'bencao', 'raio-guia'],
      ['escudo-da-fe'],
      ['arma-espiritual', 'auxilio'],
    ],
  },
  mago: {
    nome: 'Mago',
    nomeDela: 'Maga',
    resumo: 'Frágil, mas muda a luta com fogo, gelo e sono. Para quem gosta de ter opções.',
    dadoDeVida: 6,
    salvaguardas: ['int', 'sab'],
    atributos: { for: 8, des: 14, con: 14, int: 17, sab: 12, car: 10 },
    pericias: ['arcanismo', 'historia'],
    especialidades: [],
    armas: ['cajado', 'adaga'],
    armadura: null,
    escudo: false,
    conjura: 'int',
    habilidades: [['recuperacao-arcana'], [], ['truque-potente']],
    magias: [
      ['raio-de-fogo', 'raio-de-gelo', 'maos-magicas', 'misseis-magicos', 'maos-flamejantes', 'sono', 'armadura-arcana'],
      ['onda-trovejante'],
      ['raio-ardente', 'despedacar'],
    ],
  },
}

export interface DadosDaEspecie {
  nome: string
  nomeDela: string
  resumo: string
  pericias: Pericia[]
  pvPorNivel: number
  habilidades: string[]
}

export const ESPECIES: Record<Especie, DadosDaEspecie> = {
  humano: {
    nome: 'Humano',
    nomeDela: 'Humana',
    resumo: 'Aprende de tudo um pouco e, uma vez por dia, rola com vantagem quando quiser.',
    pericias: ['persuasao'],
    pvPorNivel: 0,
    habilidades: ['inspiracao'],
  },
  elfo: {
    nome: 'Elfo',
    nomeDela: 'Elfa',
    resumo: 'Sentidos afiados. Enxerga no escuro e nenhuma magia o faz dormir.',
    pericias: ['percepcao'],
    pvPorNivel: 0,
    habilidades: ['visao-no-escuro', 'nao-dorme'],
  },
  anao: {
    nome: 'Anão',
    nomeDela: 'Anã',
    resumo: 'Resistente como pedra. Tem mais vida, e veneno faz pouco efeito.',
    pericias: [],
    pvPorNivel: 1,
    habilidades: ['visao-no-escuro', 'resistencia-ana'],
  },
  pequenino: {
    nome: 'Pequenino',
    nomeDela: 'Pequenina',
    resumo: 'Pequeno, corajoso e sortudo. Quando tira 1, rola de novo.',
    pericias: [],
    pvPorNivel: 0,
    habilidades: ['sorte', 'coragem'],
  },
}
