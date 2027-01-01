import type { IdDeLugar } from '../../conteudo/aventura/lugares'
import type { Cena } from '../cena'
import type { Folha } from '../folhas'
import { montarCemiterio } from './cemiterio'
import { montarPraca } from './praca'
import { montarTorre } from './torre'
import { montarTrilha } from './trilha'

export const MONTAR: Record<IdDeLugar, (folha: Folha) => Cena> = {
  praca: montarPraca,
  torre: montarTorre,
  cemiterio: montarCemiterio,
  trilha: montarTrilha,
}
