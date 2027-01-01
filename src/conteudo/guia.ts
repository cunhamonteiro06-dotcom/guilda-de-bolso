/** O que o guia ensina, em ordem. O treino de cada lição está em src/telas/guia/licoes.tsx. */
export const LICOES = [
  {
    id: 'falar',
    titulo: 'Você diz o que faz',
    texto: [
      'Uma pessoa do grupo é o mestre: ela conta o que acontece. Você vive um herói e diz em voz alta o que ele faz.',
      'Não existe jogada certa nem botão para tudo. Se dá para imaginar, dá para tentar.',
    ],
  },
  {
    id: 'dado',
    titulo: 'O dado decide',
    texto: [
      'Quando algo pode dar errado, o mestre pede um teste. Você rola um dado de 20 lados e soma o que seu herói sabe fazer.',
      'Se o total alcançar a dificuldade, você conseguiu.',
    ],
  },
  {
    id: 'votar',
    titulo: 'O grupo escolhe junto',
    texto: [
      'Quando o caminho se divide, o mestre abre uma votação, e ela aparece no seu celular.',
      'Conversem antes de votar. Dá para mudar o voto até o mestre encerrar.',
    ],
  },
  {
    id: 'heroi',
    titulo: 'Conheça seu herói',
    texto: ['Estas palavras aparecem na tela do seu herói:'],
  },
  {
    id: 'cair',
    titulo: 'Cair não é o fim',
    texto: [
      'Com a vida em zero, seu herói cai. A cada vez dele, um dado decide: com três sortes ele fica estável, com três azares ele morre.',
      'Qualquer cura levanta o herói na hora. Por isso, cuidem uns dos outros.',
    ],
  },
] as const

export type IdDeLicao = (typeof LICOES)[number]['id']

/** O treino é uma aventura pequena: achar o gato que sumiu no porão da taverna. */
export const PORTA = {
  mestre: 'O gato da taverna sumiu no porão, e a porta está emperrada. O que você faz?',
  ideias: [
    { id: 'empurrar', fala: 'Empurro a porta com o ombro', resposta: 'Boa! Porta pesada pede força, então o mestre pede um teste de Atletismo.' },
    { id: 'procurar', fala: 'Procuro outra entrada', resposta: 'Boa! Achar o que está escondido pede atenção, então o mestre pede um teste de Percepção.' },
    { id: 'perguntar', fala: 'Peço ajuda à dona da taverna', resposta: 'Boa! Ela quer o gato de volta, então ajuda sem precisar de dado. Nem tudo é teste.' },
  ],
  depois: 'São só três ideias. Na mesa, a sua pode ser qualquer outra.',
}

export const DIFICULDADE = 12

export const CAMINHOS = {
  pergunta: 'O porão se divide em dois. Para onde o grupo vai?',
  opcoes: [
    { id: 'escada', texto: 'Descer a escada escura', amigo: 'Nina', fim: 'o grupo desce a escada' },
    { id: 'corredor', texto: 'Seguir o cheiro de queijo', amigo: 'Tobias', fim: 'o grupo segue o cheiro de queijo' },
  ],
}

export const PALAVRAS = [
  { nome: 'Vida', texto: 'Quanto você aguenta. Em zero, você cai.' },
  { nome: 'Armadura', texto: 'O número que o inimigo precisa alcançar para acertar você.' },
  { nome: 'Ações', texto: 'Seus ataques e suas perícias, que são o que você faz bem. Toque em uma para rolar.' },
  { nome: 'Poderes ou Magias', texto: 'O que gasta ao usar. Volta quando o grupo descansa.' },
]
