import { Vista } from '../../../arte/Vista'
import type { MesaAberta } from '../../../mesa/tipos'

/** Onde o grupo está, com os heróis da mesa dentro da cena. */
export function CenaDoJogador({ mesa }: { mesa: MesaAberta }) {
  const { cena } = mesa.agora
  if (!cena) {
    return (
      <section>
        <h2>A aventura</h2>
        <p className="vazio">O mestre ainda não começou a história. Aproveite para conhecer seu herói nas outras abas.</p>
      </section>
    )
  }
  return (
    <section className="cena">
      <Vista lugar={cena.lugar} grupo={mesa.personagens} />
      <h2>{cena.titulo}</h2>
      {cena.objetivo && <p>{cena.objetivo}</p>}
    </section>
  )
}
