import { useState } from 'react'
import { armadura } from '../../conteudo/equipamento'
import { habilidade } from '../../conteudo/habilidades'
import { magia } from '../../conteudo/magias'
import { NOME_DO_ATRIBUTO, PERICIAS } from '../../conteudo/pericias'
import type { Lancamento } from '../../mesa/lancamento'
import { mudarHeroi } from '../../mesa/mesa'
import type { PersonagemDaMesa } from '../../mesa/tipos'
import { calcularFicha } from '../../regras/ficha'
import { ATRIBUTOS, type Ficha as TFicha, type Pericia } from '../../regras/tipos'
import { comSinal, Pontos } from './pecas'
import { useRolar } from './Rolagem'

interface Props {
  codigo: string
  p: PersonagemDaMesa
  anotar: (l: Lancamento) => void
}

const nota = (titulo: string, tipo: Lancamento['tipo'] = 'magia', texto = ''): Lancamento => ({ tipo, titulo, texto, valor: null, d20: [], destaque: null })
const temSorte = (f: TFicha) => f.habilidades.includes('sorte')

/** Atacar e fazer testes: o que se usa a toda hora. */
export function Acoes({ p }: Pick<Props, 'p'>) {
  const f = calcularFicha(p)
  const rolar = useRolar()
  const [todas, setTodas] = useState(false)
  const sorte = temSorte(f)
  const barulho = p.armadura && armadura(p.armadura).barulhenta
  const ids = (Object.keys(PERICIAS) as Pericia[]).filter((id) => todas || p.pericias.includes(id))
  ids.sort((a, b) => f.pericias[b] - f.pericias[a] || PERICIAS[a].nome.localeCompare(PERICIAS[b].nome))

  return (
    <>
      <section>
        <h2>Atacar</h2>
        <ul className="lista">
          {f.ataques.map((a) => (
            <li key={a.id}>
              <button onClick={() => rolar({ de: 'd20', titulo: `ataca com ${a.nome}`, bonus: a.bonus, sorte, tipo: 'ataque', dano: { titulo: `causa dano com ${a.nome}`, dados: a.dano, tipo: 'dano' } })}>
                <b>{a.nome}</b>
                <small>{a.distancia ? `até ${a.alcance * 1.5} m` : 'de perto'}, dano {a.dano}</small>
                <span className="bonus">{comSinal(a.bonus)}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2>Perícias</h2>
        <ul className="lista">
          {ids.map((id) => (
            <li key={id}>
              <button onClick={() => rolar({ de: 'd20', titulo: PERICIAS[id].nome, bonus: f.pericias[id], sorte, vantagem: id === 'furtividade' && barulho ? 'desvantagem' : 'normal' })}>
                <b>{PERICIAS[id].nome}</b>
                <small>{PERICIAS[id].paraQue}</small>
                <span className="bonus">{comSinal(f.pericias[id])}</span>
              </button>
            </li>
          ))}
        </ul>
        <button className="largo" onClick={() => setTodas(!todas)}>{todas ? 'Mostrar só as treinadas' : 'Mostrar todas as perícias'}</button>
      </section>
      <section>
        <h2>Atributos</h2>
        <table className="atributos">
          <thead><tr><th>Atributo</th><th>Teste</th><th>Resistência</th></tr></thead>
          <tbody>
            {ATRIBUTOS.map((a) => (
              <tr key={a}>
                <th scope="row">{NOME_DO_ATRIBUTO[a]} <small>{p.atributos[a]}</small></th>
                <td><button aria-label={`Teste de ${NOME_DO_ATRIBUTO[a]}`} onClick={() => rolar({ de: 'd20', titulo: `Teste de ${NOME_DO_ATRIBUTO[a]}`, bonus: f.modificadores[a], sorte })}>{comSinal(f.modificadores[a])}</button></td>
                <td><button aria-label={`Resistência de ${NOME_DO_ATRIBUTO[a]}`} onClick={() => rolar({ de: 'd20', titulo: `Resistência de ${NOME_DO_ATRIBUTO[a]}`, bonus: f.salvaguardas[a], sorte })}>{comSinal(f.salvaguardas[a])}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  )
}

/** Magias, habilidades e poções: o que se gasta. */
export function Poderes({ codigo, p, anotar }: Props) {
  const f = calcularFicha(p)
  const rolar = useRolar()
  const beber = () =>
    rolar({
      de: 'dados', titulo: 'bebe uma poção de cura', dados: '2d4+2', tipo: 'cura',
      aoRolar: (l) => mudarHeroi(codigo, p.id, { pocoes: p.pocoes - 1, pv: Math.min(f.pvMax, p.pv + l.valor!) }),
    })

  return (
    <>
      {f.conjuracao && <Magias codigo={codigo} p={p} f={f} anotar={anotar} />}
      <section>
        <h2>Habilidades</h2>
        <ul className="lista">
          {f.habilidades.map((id) => {
            const h = habilidade(id)
            const max = f.usosMax[id]
            const tem = p.usos[id] ?? 0
            return (
              <li key={id} className="item">
                <b>{h.nome}</b>
                <small>{h.resumo}</small>
                {max && (
                  <span className="gasto">
                    <Pontos tem={tem} max={max} nome={`Usos de ${h.nome}`} />
                    {h.tempo !== 'descanso' && (
                      <button
                        disabled={tem < 1} aria-label={`Usar ${h.nome}`}
                        onClick={() => {
                          const usos = { ...p.usos, [id]: tem - 1 }
                          if (id === 'retomar-o-folego') {
                            return rolar({
                              de: 'dados', titulo: 'retoma o fôlego', dados: `1d10+${p.nivel}`, tipo: 'cura',
                              aoRolar: (l) => mudarHeroi(codigo, p.id, { usos, pv: Math.min(f.pvMax, p.pv + l.valor!) }),
                            })
                          }
                          mudarHeroi(codigo, p.id, { usos })
                          anotar(nota(`usa ${h.nome}`))
                        }}
                      >
                        Usar
                      </button>
                    )}
                  </span>
                )}
              </li>
            )
          })}
          <li className="item">
            <b>Poção de cura</b>
            <small>Recupera 2d4 + 2 de vida. Serve também para levantar um amigo caído.</small>
            <span className="gasto">
              <span aria-label={`${p.pocoes} poções`}>{p.pocoes === 1 ? '1 poção' : `${p.pocoes} poções`}</span>
              <button disabled={p.pocoes < 1} aria-label="Usar poção de cura" onClick={beber}>Beber</button>
            </span>
          </li>
        </ul>
      </section>
    </>
  )
}

const CIRCULOS = ['Truques', '1º círculo', '2º círculo']

function Magias({ codigo, p, f, anotar }: Props & { f: TFicha }) {
  const rolar = useRolar()
  const { mod, cd, ataque } = f.conjuracao!
  const lancar = (id: string, circulo: number) => {
    const m = magia(id)!
    if (circulo) {
      const espacos: [number, number] = [...p.espacos]
      espacos[circulo - 1]!--
      mudarHeroi(codigo, p.id, { espacos })
    }
    const e = m.efeito
    anotar(nota(`lança ${m.nome}`, 'magia', e.t === 'resistir' ? `Resistência de ${NOME_DO_ATRIBUTO[e.atributo]} contra ${cd}` : ''))
    const efeito = { titulo: `${e.t === 'cura' ? 'cura' : 'causa dano'} com ${m.nome}`, tipo: e.t === 'cura' ? 'cura' : 'dano' } as const
    if (e.t === 'ataque') rolar({ de: 'd20', titulo: `ataca com ${m.nome}`, bonus: ataque, sorte: temSorte(f), tipo: 'ataque', dano: { ...efeito, dados: e.dano } })
    else if (e.t === 'arma-espiritual') rolar({ de: 'd20', titulo: `ataca com ${m.nome}`, bonus: ataque, sorte: temSorte(f), tipo: 'ataque', dano: { ...efeito, dados: `${e.dano}+${mod}` } })
    else if (e.t === 'cura') rolar({ de: 'dados', ...efeito, dados: `${e.dados}+${mod + (f.habilidades.includes('discipulo-da-vida') ? 2 + circulo : 0)}` })
    else if (e.t === 'certeiro') rolar({ de: 'dados', ...efeito, dados: `${e.dardos}d4+${e.dardos}` })
    else if (e.t === 'resistir' && e.dano) rolar({ de: 'dados', ...efeito, dados: e.dano })
  }

  return (
    <section>
      <h2>Magias</h2>
      <p className="explica">Para resistir às suas magias, o alvo precisa tirar <b>{cd}</b> ou mais.</p>
      {[0, 1, 2].map((circulo) => {
        const ids = f.magias.filter((id) => magia(id)!.circulo === circulo)
        if (!ids.length) return null
        const max = circulo ? f.espacosMax[circulo - 1]! : 0
        const tem = circulo ? p.espacos[circulo - 1]! : 0
        return (
          <div key={circulo}>
            <h3>
              {CIRCULOS[circulo]}
              {circulo ? <Pontos tem={tem} max={max} nome={`Espaços de ${CIRCULOS[circulo]}`} /> : <small>à vontade</small>}
            </h3>
            <ul className="lista">
              {ids.map((id) => {
                const m = magia(id)!
                return (
                  <li key={id} className="item">
                    <b>{m.nome}</b>
                    <small>{m.resumo}</small>
                    <span className="gasto">
                      <span>{m.tempo === 'bonus' ? 'Ação bônus' : 'Ação'}{m.concentracao ? ', concentração' : ''}</span>
                      <button disabled={circulo > 0 && tem < 1} aria-label={`Lançar ${m.nome}`} onClick={() => lancar(id, circulo)}>Lançar</button>
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
    </section>
  )
}
