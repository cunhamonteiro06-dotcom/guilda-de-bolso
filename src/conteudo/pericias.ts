import type { Atributo, Pericia } from '../regras/tipos'

export const NOME_DO_ATRIBUTO: Record<Atributo, string> = {
  for: 'Força', des: 'Destreza', con: 'Constituição', int: 'Inteligência', sab: 'Sabedoria', car: 'Carisma',
}

export const PERICIAS: Record<Pericia, { nome: string; atributo: Atributo; paraQue: string }> = {
  acrobacia: { nome: 'Acrobacia', atributo: 'des', paraQue: 'Equilibrar-se, rolar, escapar de uma queda' },
  adestrar: { nome: 'Adestrar animais', atributo: 'sab', paraQue: 'Acalmar ou guiar um bicho' },
  arcanismo: { nome: 'Arcanismo', atributo: 'int', paraQue: 'Reconhecer magias e objetos encantados' },
  atletismo: { nome: 'Atletismo', atributo: 'for', paraQue: 'Escalar, nadar, saltar, empurrar' },
  atuacao: { nome: 'Atuação', atributo: 'car', paraQue: 'Cantar, contar histórias, prender a atenção' },
  enganacao: { nome: 'Enganação', atributo: 'car', paraQue: 'Mentir e disfarçar' },
  furtividade: { nome: 'Furtividade', atributo: 'des', paraQue: 'Andar sem ser visto nem ouvido' },
  historia: { nome: 'História', atributo: 'int', paraQue: 'Lembrar de reinos, guerras e lendas' },
  intimidacao: { nome: 'Intimidação', atributo: 'car', paraQue: 'Conseguir algo na base da ameaça' },
  intuicao: { nome: 'Intuição', atributo: 'sab', paraQue: 'Perceber se alguém mente ou esconde algo' },
  investigacao: { nome: 'Investigação', atributo: 'int', paraQue: 'Juntar pistas e achar mecanismos' },
  medicina: { nome: 'Medicina', atributo: 'sab', paraQue: 'Estabilizar um ferido, descobrir uma doença' },
  natureza: { nome: 'Natureza', atributo: 'int', paraQue: 'Conhecer plantas, bichos e o clima' },
  percepcao: { nome: 'Percepção', atributo: 'sab', paraQue: 'Ver, ouvir e notar o que está em volta' },
  persuasao: { nome: 'Persuasão', atributo: 'car', paraQue: 'Convencer com boas maneiras' },
  prestidigitacao: { nome: 'Prestidigitação', atributo: 'des', paraQue: 'Bater carteira, abrir fechadura' },
  religiao: { nome: 'Religião', atributo: 'int', paraQue: 'Conhecer deuses, ritos e mortos-vivos' },
  sobrevivencia: { nome: 'Sobrevivência', atributo: 'sab', paraQue: 'Seguir rastros e achar o caminho' },
}
