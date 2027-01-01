import type { Registro as Entrada } from '../../mesa/tipos'

const hora = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' })

/** O que aconteceu na mesa, do mais novo para o mais antigo. */
export function Registro({ registro }: { registro: Entrada[] }) {
  if (!registro.length) return <p className="vazio">As rolagens da mesa aparecem aqui.</p>
  return (
    <ol className="registro" aria-label="Registro da mesa">
      {registro.map((r) => (
        <li key={r.id} data-tipo={r.tipo} data-destaque={r.destaque ?? undefined}>
          {r.tipo === 'aviso' ? (
            <p className="aviso">{r.titulo}</p>
          ) : (
            <>
              <p>
                <b>{r.nome}</b> {r.titulo}
                <small>{r.texto}</small>
              </p>
              {r.valor !== null && <output>{r.valor}</output>}
            </>
          )}
          <time dateTime={r.em.toISOString()}>{hora.format(r.em)}</time>
        </li>
      ))}
    </ol>
  )
}
