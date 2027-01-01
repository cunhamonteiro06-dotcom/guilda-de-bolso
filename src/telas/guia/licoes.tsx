import { useState, type ReactNode } from 'react'
import { Vista } from '../../arte/Vista'
import { CAMINHOS, DIFICULDADE, PALAVRAS, PORTA, type IdDeLicao } from '../../conteudo/guia'
import { HEROIS } from '../../conteudo/herois'
import type { Lancamento } from '../../mesa/lancamento'
import { calcularFicha } from '../../regras/ficha'
import { Urna } from '../mesa/historia/Urna'
import { Boneco, Vida } from '../mesa/pecas'
import { useRolar } from '../mesa/Rolagem'

const heroi = (id: string) => HEROIS.find((h) => h.id === id)!.personagem
const bento = heroi('bento')
const nina = heroi('nina')
const GRUPO = [bento, nina, heroi('tobias')]
const ficha = calcularFicha(bento)
const POCAO = { de: 'dados', dados: '2d4+2', tipo: 'cura' } as const

/** Cada treino avisa quando a pessoa já experimentou. Acertar ou errar tanto faz. */
type Treino = (p: { aoTreinar: () => void }) => ReactNode

const Falar: Treino = ({ aoTreinar }) => {
  const [dita, setDita] = useState<string | null>(null)
  const ideia = PORTA.ideias.find((i) => i.id === dita)
  return (
    <>
      <section className="cena"><Vista lugar="praca" grupo={GRUPO} /></section>
      <section className="chamado">
        <h2>O mestre pergunta</h2>
        <p>“{PORTA.mestre}”</p>
        <div className="urna" role="radiogroup" aria-label="O que você faz?">
          {PORTA.ideias.map((i) => (
            <button key={i.id} role="radio" aria-checked={i.id === dita} onClick={() => { setDita(i.id); aoTreinar() }}><b>{i.fala}</b></button>
          ))}
        </div>
        <div role="status">{ideia && <><p>{ideia.resposta}</p><p className="explica">{PORTA.depois}</p></>}</div>
      </section>
    </>
  )
}

const Dado: Treino = ({ aoTreinar }) => {
  const rolar = useRolar()
  const [so, setSo] = useState<Lancamento | null>(null)
  const [juntos, setJuntos] = useState<Lancamento | null>(null)
  const bonus = ficha.pericias.atletismo
  const passou = (l: Lancamento) => l.valor! >= DIFICULDADE
  return (
    <>
      <section className="chamado">
        <h2>A porta emperrada</h2>
        <p>Bento empurra com o ombro. Teste de <b>Atletismo</b>: precisa tirar <b>{DIFICULDADE}</b> ou mais.</p>
        {so ? (
          <div role="status">
            <p>O dado deu <b>{so.d20[0]}</b>, e Bento soma <b>{bonus}</b> em Atletismo. Total: <b>{so.valor}</b>.</p>
            <p>{passou(so) ? 'A porta abriu!' : `Precisava de ${DIFICULDADE}, então a porta nem se mexeu. Falhar também faz a história andar.`}</p>
          </div>
        ) : (
          <button className="forte grande" onClick={() => rolar({ de: 'd20', titulo: 'Atletismo', bonus, aoRolar: setSo })}>Rolar Atletismo</button>
        )}
      </section>
      {so && (
        <section className="chamado">
          <h2>Com ajuda</h2>
          <p>{passou(so) ? 'Há um armário caído no caminho. Nina empurra junto.' : 'Nina vem empurrar junto.'} Isso dá <b>vantagem</b>: você rola dois dados e fica com o maior.</p>
          {juntos ? (
            <div role="status">
              <p>{juntos.texto}</p>
              <p>{passou(juntos) ? 'Caminho livre!' : 'Não foi desta vez. O mestre conta o que acontece, e o grupo tenta outra ideia.'}</p>
              <p className="explica">Desvantagem é o contrário: são dois dados e vale o menor.</p>
            </div>
          ) : (
            <button
              className="forte grande"
              onClick={() => rolar({ de: 'd20', titulo: 'Atletismo', bonus, vantagem: 'vantagem', aoRolar: (l) => { setJuntos(l); aoTreinar() } })}
            >
              Rolar com vantagem
            </button>
          )}
        </section>
      )}
    </>
  )
}

const Votar: Treino = ({ aoTreinar }) => {
  const [voto, setVoto] = useState<string | null>(null)
  const escolhida = CAMINHOS.opcoes.find((o) => o.id === voto)
  return (
    <section className="chamado">
      <h2>{CAMINHOS.pergunta}</h2>
      <Urna
        pergunta={CAMINHOS.pergunta} aberta aoVotar={(id) => { setVoto(id); aoTreinar() }}
        opcoes={CAMINHOS.opcoes.map((o) => {
          const minha = o.id === voto
          return { id: o.id, texto: o.texto, minha, venceu: false, votos: minha ? 2 : 1, quem: minha ? `${o.amigo}, você` : o.amigo }
        })}
      />
      <p role="status">{escolhida ? `Estava empatado e seu voto decidiu: ${escolhida.fim}.` : 'Nina e Tobias já votaram, e deu empate.'}</p>
    </section>
  )
}

const Heroi: Treino = ({ aoTreinar }) => {
  const rolar = useRolar()
  const [cura, setCura] = useState<number | null>(null)
  const pv = Math.min(ficha.pvMax, 3 + (cura ?? 0))
  return (
    <>
      <dl className="palavras">{PALAVRAS.map((p) => <div key={p.nome}><dt>{p.nome}</dt><dd>{p.texto}</dd></div>)}</dl>
      <section className="chamado">
        <h2>Bento se machucou</h2>
        <p>Um degrau podre quebrou. Beba a poção dele para recuperar a vida.</p>
        <div className="ferido">
          <span className="palco"><Boneco de={bento} /></span>
          <div>
            <b>{bento.nome}</b>
            <Vida pv={pv} max={ficha.pvMax} />
            <small>Armadura {ficha.ca}</small>
          </div>
        </div>
        <ul className="lista">
          <li className="item">
            <b>Poção de cura</b>
            <small>Recupera 2d4 + 2 de vida: dois dados de 4 lados, mais 2.</small>
            <span className="gasto">
              <span>{cura === null ? '1 poção' : '0 poções'}</span>
              <button disabled={cura !== null} aria-label="Beber poção de cura" onClick={() => rolar({ ...POCAO, titulo: 'Poção de cura', aoRolar: (l) => { setCura(l.valor!); aoTreinar() } })}>Beber</button>
            </span>
          </li>
        </ul>
        <p role="status">{cura !== null && `A vida subiu de 3 para ${pv}, e a poção acabou. Guarde a sua para a hora certa.`}</p>
      </section>
    </>
  )
}

const Cair: Treino = ({ aoTreinar }) => {
  const rolar = useRolar()
  const max = calcularFicha(nina).pvMax
  const [estado, setEstado] = useState<'caida' | 'estavel' | 'de pe'>('caida')
  const [pv, setPv] = useState(0)
  return (
    <section className="chamado">
      <h2>Nina caiu</h2>
      <p>Uma prateleira desabou em cima dela. Como você ajuda?</p>
      <div className="ferido" data-caido={pv === 0 || undefined}>
        <span className="palco"><Boneco de={nina} /></span>
        <div>
          <b>{nina.nome}</b>
          <Vida pv={pv} max={max} />
          <small>{{ caida: 'Em perigo', estavel: 'Estável, mas desmaiada', 'de pe': 'De pé' }[estado]}</small>
        </div>
      </div>
      <div className="linha">
        <button
          className="forte" disabled={pv > 0}
          onClick={() => rolar({ ...POCAO, titulo: 'Poção para Nina', aoRolar: (l) => { setPv(Math.min(max, l.valor!)); setEstado('de pe'); aoTreinar() } })}
        >
          Dar uma poção
        </button>
        <button disabled={estado !== 'caida'} onClick={() => { setEstado('estavel'); aoTreinar() }}>Estancar o ferimento</button>
      </div>
      <p role="status">
        {estado === 'de pe' && `Nina acordou com ${pv} de vida e já pode agir. E olhe quem estava atrás da prateleira: o gato!`}
        {estado === 'estavel' && 'O perigo passou, mas ela só acorda com cura. Na mesa, isso é um teste de Medicina.'}
      </p>
    </section>
  )
}

export const TREINOS: Record<IdDeLicao, Treino> = { falar: Falar, dado: Dado, votar: Votar, heroi: Heroi, cair: Cair }
