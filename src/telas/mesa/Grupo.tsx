import type { MesaAberta } from '../../mesa/tipos'
import { calcularFicha } from '../../regras/ficha'
import { Boneco, Vida } from './pecas'

/** Os heróis da mesa, só para olhar. */
export function Grupo({ mesa }: { mesa: MesaAberta }) {
  return (
    <section>
      <h2>{mesa.nome}</h2>
      <ul className="grupo">
        {mesa.personagens.map((p) => (
          <li key={p.id}>
            <span className="palco"><Boneco de={p} tamanho={2} /></span>
            <div>
              <b>{p.nome}</b>
              <small>{mesa.jogadores.find((j) => j.uid === p.dono)?.nome ?? 'sem jogador'}</small>
              <Vida pv={p.pv} max={calcularFicha(p).pvMax} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
