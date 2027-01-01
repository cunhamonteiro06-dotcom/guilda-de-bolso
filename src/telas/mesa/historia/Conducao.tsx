import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Vista } from '../../../arte/Vista'
import { cena as cenaDaAventura, SINO } from '../../../conteudo/aventura/sino'
import type { CenaDaAventura, TesteDaCena } from '../../../conteudo/aventura/tipos'
import { monstro } from '../../../conteudo/monstros'
import { apurar, nomeDoTeste, nomesDe, respostas } from '../../../mesa/historia'
import { abrirVotacao, decidirVotacao, encerrarPedido, irParaCena, salvarNotas, tirarVotacao } from '../../../mesa/mesa'
import type { MesaAberta } from '../../../mesa/tipos'
import { comSinal } from '../pecas'
import { useRolar } from '../Rolagem'
import { CenaLivre, NovaVotacao, PedirTeste } from './Janelas'

type Aberta = { o: 'teste'; sugestao?: TesteDaCena } | { o: 'votacao' } | { o: 'livre' } | null

/** O painel do mestre para conduzir a história. */
export function Conducao({ mesa }: { mesa: MesaAberta }) {
  const atual = mesa.historia.cena
  const [vendo, setVendo] = useState(atual ?? SINO.comeco)
  const [janela, setJanela] = useState<Aberta>(null)
  const fechar = () => setJanela(null)
  useEffect(() => {
    if (atual) setVendo(atual)
  }, [atual])

  if (!mesa.temHistoria) return <RegrasAntigas />
  const c = cenaDaAventura(vendo)
  const livre = vendo === 'livre' ? mesa.agora.cena : null

  return (
    <>
      <Acontecendo mesa={mesa} irPara={(id) => irParaCena(mesa, cenaDaAventura(id)!)} />

      {!atual && (
        <section>
          <h2>{SINO.titulo}</h2>
          <p>Uma aventura para uma noite. Cada cena traz um texto para ler em voz alta, testes prontos e ideias para quando os jogadores surpreenderem você. Leia a primeira abaixo e comece quando todos estiverem prontos.</p>
        </section>
      )}

      {c ? <Roteiro mesa={mesa} c={c} ver={setVendo} pedir={(sugestao) => setJanela({ o: 'teste', sugestao })} /> : livre && (
        <section className="cena">
          <Vista lugar={livre.lugar} grupo={mesa.personagens} />
          <h2>{livre.titulo}</h2>
          <p>{livre.objetivo}</p>
          <p className="explica">Cena livre: conte o que quiser. Para voltar ao roteiro, escolha uma cena em "Todas as cenas".</p>
        </section>
      )}

      <section>
        <h2>Improvisar</h2>
        <div className="linha">
          <button onClick={() => setJanela({ o: 'teste' })} disabled={!mesa.personagens.length}>Pedir outro teste</button>
          <button onClick={() => setJanela({ o: 'votacao' })}>Abrir votação</button>
          <button onClick={() => setJanela({ o: 'livre' })}>Cena livre</button>
        </div>
      </section>

      <section>
        <h2>Todas as cenas</h2>
        <ol className="lista">
          {SINO.cenas.map((x) => (
            <li key={x.id}>
              <button onClick={() => { setVendo(x.id); scrollTo({ top: 0 }) }} aria-current={x.id === vendo || undefined}>
                <b>{x.titulo}</b>
                <small>Ato {x.ato}{x.id === atual ? ', o grupo está aqui' : mesa.historia.vistas.includes(x.id) ? ', já visitada' : ''}</small>
              </button>
            </li>
          ))}
        </ol>
      </section>
      <Notas mesa={mesa} />

      {janela?.o === 'teste' && <PedirTeste mesa={mesa} sugestao={janela.sugestao} aoFechar={fechar} />}
      {janela?.o === 'votacao' && <NovaVotacao mesa={mesa} aoFechar={fechar} />}
      {janela?.o === 'livre' && <CenaLivre mesa={mesa} aoFechar={fechar} />}
    </>
  )
}

function Roteiro({ mesa, c, ver, pedir }: { mesa: MesaAberta; c: CenaDaAventura; ver: (id: string) => void; pedir: (t: TesteDaCena) => void }) {
  const aqui = mesa.historia.cena === c.id
  const escolhida = c.votacao?.opcoes.find((o) => o.id === mesa.historia.escolhas[c.id])
  return (
    <>
      <section className="cena">
        <Vista lugar={c.lugar} grupo={mesa.personagens} />
        <h2>{c.titulo}</h2>
        {aqui
          ? <p>O grupo está aqui. Nos celulares aparece: <b>{c.objetivo}</b></p>
          : <button className="forte grande" onClick={() => irParaCena(mesa, c)}>{mesa.historia.cena ? 'Levar o grupo para cá' : 'Começar a aventura'}</button>}
      </section>

      <section>
        <h2>Leia em voz alta</h2>
        <div className="leitura">{c.ler.map((t) => <p key={t}>{t}</p>)}</div>
      </section>

      <section>
        <h2>Só você sabe</h2>
        <p>{c.mestre}</p>
      </section>

      <section>
        <h2>Testes</h2>
        <ul className="lista">
          {c.testes.map((t) => (
            <li key={t.titulo} className="item">
              <b>{t.titulo}</b>
              <small>{nomeDoTeste(t.teste)}, dificuldade {t.cd}</small>
              <dl className="desfecho">
                <div><dt>Se passar</dt><dd>{t.passou}</dd></div>
                <div><dt>Se falhar</dt><dd>{t.falhou}</dd></div>
              </dl>
              <span className="gasto"><button disabled={!aqui || !mesa.personagens.length} onClick={() => pedir(t)} aria-label={`Pedir teste: ${t.titulo}`}>Pedir</button></span>
            </li>
          ))}
        </ul>
        {!aqui && <p className="explica">Leve o grupo para esta cena para pedir os testes.</p>}
      </section>

      {c.pessoas && (
        <section>
          <h2>Quem está aqui</h2>
          <ul className="lista">
            {c.pessoas.map((p) => <li key={p.nome} className="item"><b>{p.nome}</b><small>{p.quem}</small><q>{p.fala}</q></li>)}
          </ul>
        </section>
      )}

      {c.inimigos && <Inimigos mesa={mesa} c={c} />}

      <section>
        <h2>Se os jogadores…</h2>
        {c.seJogadores.map((s) => <details key={s.se}><summary>{s.se}</summary><p>{s.entao}</p></details>)}
      </section>

      <section>
        <h2>{c.fim ? 'Como termina' : 'Para onde ir'}</h2>
        {c.fim && <p>{c.fim}</p>}
        {c.votacao && (
          <>
            <p><b>{c.votacao.pergunta}</b> {c.votacao.opcoes.map((o) => o.texto).join(', ou ')}.</p>
            {escolhida && <p className="explica">O grupo já decidiu: {escolhida.texto}.</p>}
            <div className="linha"><button disabled={!aqui || !!mesa.agora.votacao?.aberta} onClick={() => abrirVotacao(mesa, c.votacao!.pergunta, c.votacao!.opcoes)}>Abrir a votação</button></div>
          </>
        )}
        {(c.votacao || c.seguir) && (
          <ul className="lista">
            {[...(c.votacao?.opcoes ?? []), ...(c.seguir ?? [])].map((s) => (
              <li key={s.vai}><button onClick={() => { ver(s.vai); scrollTo({ top: 0 }) }}><b>{s.texto}</b><small>Abre a cena "{cenaDaAventura(s.vai)!.titulo}" só para você</small></button></li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}

function Inimigos({ mesa, c }: { mesa: MesaAberta; c: CenaDaAventura }) {
  const rolar = useRolar()
  const tamanho = Math.max(3, Math.min(5, mesa.personagens.length)) - 3
  return (
    <section>
      <h2>Inimigos</h2>
      <ul className="lista">
        {c.inimigos!.map((i) => {
          const m = monstro(i.monstro)
          return (
            <li key={i.monstro} className="item">
              <b>{i.quantos[tamanho]} × {m.nome}</b>
              <small>{i.quando} {m.tatica}</small>
              <dl>
                <div><dt>Armadura</dt><dd>{m.ca}</dd></div>
                <div><dt>Vida</dt><dd>{m.pv}</dd></div>
                <div><dt>Anda</dt><dd>{m.deslocamento * 1.5} m</dd></div>
              </dl>
              <div className="linha">
                {m.ataques.map((a) => (
                  <button key={a.id} onClick={() => rolar({ de: 'd20', titulo: `${m.nome} ataca com ${a.nome}`, bonus: a.bonus, tipo: 'ataque', dano: { titulo: `${m.nome} causa dano`, dados: a.dano, tipo: 'dano' } })}>
                    {a.nome} {comSinal(a.bonus)}
                  </button>
                ))}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** O que está aberto agora: quem já rolou, quem falta votar. */
function Acontecendo({ mesa, irPara }: { mesa: MesaAberta; irPara: (cena: string) => void }) {
  const { pedido, votacao } = mesa.agora
  return (
    <>
      {pedido && (
        <section className="chamado" aria-label="Teste em andamento">
          <h2>{pedido.titulo}</h2>
          <p>{nomeDoTeste(pedido.teste)}, dificuldade {mesa.historia.cd}{pedido.cd === null ? ' (escondida)' : ''}</p>
          <ul className="placar">
            {respostas(pedido, mesa.registro, mesa.personagens, mesa.historia.cd).map(({ heroi, rolagem, passou }) => (
              <li key={heroi.id} data-passou={passou ?? undefined}>
                <b>{heroi.nome}</b>
                <span>{rolagem ? (passou ? 'Conseguiu' : 'Falhou') : 'Esperando…'}</span>
                <output>{rolagem?.valor ?? ''}</output>
              </li>
            ))}
          </ul>
          <button onClick={() => encerrarPedido(mesa)}>Encerrar o teste</button>
        </section>
      )}
      {votacao && <Urna mesa={mesa} irPara={irPara} />}
    </>
  )
}

function Urna({ mesa, irPara }: { mesa: MesaAberta; irPara: (cena: string) => void }) {
  const v = mesa.agora.votacao!
  const { votos, total, naFrente } = apurar(v, mesa.votos)
  const votantes = mesa.jogadores.filter((j) => !j.removido).length
  const atual = mesa.historia.cena && cenaDaAventura(mesa.historia.cena)
  const destino = atual && atual.votacao?.opcoes.find((o) => o.id === v.vencedora)
  const rodape: ReactNode = v.aberta
    ? <p className="explica">{total} de {votantes} votaram. {naFrente.length > 1 ? 'Deu empate: toque na opção que vale.' : 'Toque na opção para encerrar com ela.'}</p>
    : <div className="linha">{destino && <button className="forte" onClick={() => irPara(destino.vai)}>Ir para "{cenaDaAventura(destino.vai)!.titulo}"</button>}<button onClick={() => tirarVotacao(mesa)}>Tirar da tela</button></div>
  return (
    <section className="chamado" aria-label="Votação em andamento">
      <h2>{v.pergunta}</h2>
      <div className="urna">
        {v.opcoes.map((o) => (
          <button key={o.id} disabled={!v.aberta} data-venceu={v.vencedora === o.id || undefined} onClick={() => decidirVotacao(mesa, o.id)} aria-label={`Encerrar com: ${o.texto}`}>
            <b>{o.texto}</b>
            <small>{nomesDe(votos[o.id]!, mesa.jogadores) || 'sem votos'}</small>
            <span className="bonus">{votos[o.id]!.length}</span>
          </button>
        ))}
      </div>
      {rodape}
    </section>
  )
}

/** Notas do mestre, salvas sozinhas. Fora do momento de digitar, mostra sempre o que está no banco. */
function Notas({ mesa }: { mesa: MesaAberta }) {
  const noBanco = mesa.historia.notas
  const [rascunho, setRascunho] = useState<string | null>(null)
  const pendente = rascunho !== null && rascunho !== noBanco
  const salvar = useRef(() => {})
  salvar.current = () => {
    if (pendente) salvarNotas(mesa, rascunho)
  }
  useEffect(() => {
    if (rascunho === null) return
    if (!pendente) return setRascunho(null)
    const relogio = setTimeout(() => salvar.current(), 800)
    return () => clearTimeout(relogio)
  }, [rascunho, pendente])
  useEffect(() => () => salvar.current(), []) // trocou de aba: salva o que faltava
  return (
    <section>
      <h2>Suas notas</h2>
      <textarea aria-label="Suas notas" value={rascunho ?? noBanco} onChange={(e) => setRascunho(e.target.value)} onBlur={() => salvar.current()} maxLength={20000} rows={6} placeholder="Nomes inventados, promessas, quem ficou com as moedas…" />
      <small role="status">{pendente ? 'Salvando…' : noBanco ? 'Notas salvas. Só você vê.' : 'Só você vê.'}</small>
    </section>
  )
}

function RegrasAntigas() {
  return (
    <section>
      <h2>Falta atualizar o Firebase</h2>
      <p>A história precisa de regras novas no banco de dados. O resto da mesa funciona normalmente.</p>
      <ol className="passos">
        <li>Abra <a href="https://raw.githubusercontent.com/cunhamonteiro06-dotcom/guilda-de-bolso/main/firestore.rules">este arquivo</a> e copie tudo.</li>
        <li>No <a href="https://console.firebase.google.com">Firebase</a>, vá em Firestore Database, aba Regras.</li>
        <li>Apague o que estiver lá, cole e toque em Publicar.</li>
        <li>Recarregue esta página.</li>
      </ol>
    </section>
  )
}
