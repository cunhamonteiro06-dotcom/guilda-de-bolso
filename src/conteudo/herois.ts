import type { Personagem } from '../regras/tipos'
import { criarPersonagem, type Escolhas } from './criar'

export interface HeroiPronto {
  id: string
  titulo: string
  personagem: Personagem
}

const pronto = (id: string, titulo: string, e: Escolhas, mais: Partial<Personagem> = {}): HeroiPronto => ({
  id,
  titulo,
  personagem: { ...criarPersonagem(e), ...mais },
})

// A ordem alterna as classes para os quatro primeiros pares darem um grupo completo: 0, 2, 4 e 6.
export const HEROIS: HeroiPronto[] = [
  pronto('bento', 'Guerreiro humano', {
    nome: 'Bento Ferraz', classe: 'guerreiro', especie: 'humano', pele: 1,
    historia: 'Filho do ferreiro de Pedrafonte. Ajudou o pai a consertar o sino quando era criança e prometeu que ele nunca mais calaria.',
  }),
  pronto('dora', 'Guerreira anã', {
    nome: 'Dora Pedrabrava', classe: 'guerreiro', especie: 'anao', pele: 0,
    historia: 'Deixou a mina depois de brigar com o capataz. Fala alto, ri mais alto ainda e resolve quase tudo com o machado.',
  }, { armas: ['machado-grande', 'machadinha'], escudo: false }),
  pronto('nina', 'Ladina pequenina', {
    nome: 'Nina Pé-Leve', classe: 'ladino', especie: 'pequenino', pele: 2,
    historia: 'Cresceu nos telhados da cidade grande. Veio para a vila se esconder de uma dívida e acabou gostando do lugar.',
  }),
  pronto('cael', 'Ladino elfo', {
    nome: 'Cael Sombraverde', classe: 'ladino', especie: 'elfo', pele: 3,
    historia: 'Batedor da mata, conhece cada trilha. Na noite do roubo viu luzes andando entre as árvores e ninguém acreditou.',
  }),
  pronto('celeste', 'Clériga humana', {
    nome: 'Irmã Celeste', classe: 'clerigo', especie: 'humano', pele: 3,
    historia: 'Toca o sino todas as noites desde os quinze anos. Foi a primeira a ver a torre vazia e se culpa por ter dormido.',
  }),
  pronto('tobias', 'Clérigo anão', {
    nome: 'Tobias Barbaclara', classe: 'clerigo', especie: 'anao', pele: 1,
    historia: 'Curandeiro viajante com mais histórias que remédios. Diz que já enterrou um morto duas vezes, e não está brincando.',
  }),
  pronto('iris', 'Maga elfa', {
    nome: 'Íris Luarana', classe: 'mago', especie: 'elfo', pele: 0,
    historia: 'Estuda os símbolos gravados no sino há anos. É a única que sabe ler parte deles, e o que leu não a deixa dormir.',
  }),
  pronto('olavo', 'Mago pequenino', {
    nome: 'Olavo Faísca', classe: 'mago', especie: 'pequenino', pele: 2,
    historia: 'Aprendeu magia em um livro achado no lixo de uma torre. Faltam páginas, então às vezes ele improvisa.',
  }),
]
