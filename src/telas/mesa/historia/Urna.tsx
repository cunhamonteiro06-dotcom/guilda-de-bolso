export interface OpcaoDaUrna {
  id: string
  texto: string
  /** Quem votou, para mostrar embaixo: "Lia, Rui". */
  quem: string
  votos: number
  minha: boolean
  venceu: boolean
}

/** As opções de uma votação, com os votos de cada uma. */
export function Urna({ pergunta, opcoes, aberta, aoVotar }: { pergunta: string; opcoes: OpcaoDaUrna[]; aberta: boolean; aoVotar: (id: string) => void }) {
  return (
    <div className="urna" role="radiogroup" aria-label={pergunta}>
      {opcoes.map((o) => (
        <button key={o.id} role="radio" aria-checked={o.minha} disabled={!aberta} data-venceu={o.venceu || undefined} onClick={() => aoVotar(o.id)}>
          <b>{o.texto}</b>
          <small>{o.venceu ? 'Foi a escolha do grupo' : o.votos ? o.quem : 'sem votos'}</small>
          <span className="bonus">{o.votos}</span>
        </button>
      ))}
    </div>
  )
}
