import type { Personagem } from '../regras/tipos'
import { criarPersonagem, type Escolhas } from './criar'

export interface HeroiPronto {
  id: string
  personagem: Personagem
}

const pronto = (id: string, e: Escolhas, mais: Partial<Personagem> = {}): HeroiPronto => ({
  id,
  personagem: { ...criarPersonagem(e), ...mais },
})

// A ordem alterna as classes para os quatro primeiros pares darem um grupo completo: 0, 2, 4 e 6.
export const HEROIS: HeroiPronto[] = [
  pronto('bento', {
    nome: 'Bento Ferraz', classe: 'guerreiro', especie: 'humano', trata: 'ele', visual: { pele: 1, cabelo: 1, cor: 0, barba: true },
    historia: 'Filho do ferreiro de Pedrafonte. Ajudou o pai a consertar o sino quando era criança e prometeu que ele nunca mais calaria.',
  }),
  pronto('dora', {
    nome: 'Dora Pedrabrava', classe: 'guerreiro', especie: 'anao', trata: 'ela', visual: { pele: 0, cabelo: 2, cor: 1, barba: false },
    historia: 'Deixou a mina depois de brigar com o capataz. Fala alto, ri mais alto ainda e resolve quase tudo com o machado.',
  }, { armas: ['machado-grande', 'machadinha'], escudo: false }),
  pronto('nina', {
    nome: 'Nina Pé-Leve', classe: 'ladino', especie: 'pequenino', trata: 'ela', visual: { pele: 2, cabelo: 0, cor: 3, barba: false },
    historia: 'Cresceu nos telhados da cidade grande. Veio para a vila se esconder de uma dívida e acabou gostando do lugar.',
  }),
  pronto('cael', {
    nome: 'Cael Sombraverde', classe: 'ladino', especie: 'elfo', trata: 'ele', visual: { pele: 3, cabelo: 0, cor: 2, barba: false },
    historia: 'Batedor da mata, conhece cada trilha. Na noite do roubo viu luzes andando entre as árvores e ninguém acreditou.',
  }),
  pronto('celeste', {
    nome: 'Irmã Celeste', classe: 'clerigo', especie: 'humano', trata: 'ela', visual: { pele: 3, cabelo: 0, cor: 1, barba: false },
    historia: 'Toca o sino todas as noites desde os quinze anos. Foi a primeira a ver a torre vazia e se culpa por ter dormido.',
  }),
  pronto('tobias', {
    nome: 'Tobias Barbaclara', classe: 'clerigo', especie: 'anao', trata: 'ele', visual: { pele: 1, cabelo: 3, cor: 0, barba: true },
    historia: 'Curandeiro viajante com mais histórias que remédios. Diz que já enterrou um morto duas vezes, e não está brincando.',
  }),
  pronto('iris', {
    nome: 'Íris Luarana', classe: 'mago', especie: 'elfo', trata: 'ela', visual: { pele: 0, cabelo: 2, cor: 3, barba: false },
    historia: 'Estuda os símbolos gravados no sino há anos. É a única que sabe ler parte deles, e o que leu não a deixa dormir.',
  }),
  pronto('olavo', {
    nome: 'Olavo Faísca', classe: 'mago', especie: 'pequenino', trata: 'ele', visual: { pele: 2, cabelo: 4, cor: 1, barba: true },
    historia: 'Aprendeu magia em um livro achado no lixo de uma torre. Faltam páginas, então às vezes ele improvisa.',
  }),
]
