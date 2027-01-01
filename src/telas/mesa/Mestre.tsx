import { useState } from 'react'
import { tituloDe } from '../../conteudo/criar'
import { apagarHeroi, descansarTodos, entregar, mudarHeroi, remover, subirTodos, trancar } from '../../mesa/mesa'
import type { MesaAberta, PersonagemDaMesa } from '../../mesa/tipos'
import { calcularFicha } from '../../regras/ficha'
import { ControleDeVida } from './ControleDeVida'
import { Contador, Dados } from './Dados'
import { Conducao } from './historia/Conducao'
import { Abas, Boneco, Janela, Pontos } from './pecas'
import { Registro } from './Registro'

export function Mestre({ mesa }: { mesa: MesaAberta }) {
  const [aba, setAba] = useState('historia')
  return (
    <main className="mesa jogo mestre">
      <header className="topo">
        <h1>{mesa.nome}</h1>
        <Convite codigo={mesa.codigo} nome={mesa.nome} trancada={mesa.trancada} />
      </header>
      <Abas
        atual={aba} aoMudar={setAba}
        abas={[
          { id: 'historia', nome: 'História', conteudo: <Conducao mesa={mesa} /> },
          { id: 'herois', nome: 'Heróis', conteudo: <Herois mesa={mesa} /> },
          { id: 'dados', nome: 'Dados', conteudo: <Dados /> },
          { id: 'registro', nome: 'Registro', soEstreita: true, conteudo: <section><h2>Registro</h2><Registro registro={mesa.registro} /></section> },
          { id: 'mesa', nome: 'Mesa', conteudo: <Ajustes mesa={mesa} /> },
        ]}
      />
      <aside className="lado"><h2>Registro</h2><Registro registro={mesa.registro} /></aside>
    </main>
  )
}

function useCopiar(): [string | null, (texto: string, dito: string) => void] {
  const [aviso, setAviso] = useState<string | null>(null)
  return [aviso, (texto, dito) => {
    navigator.clipboard.writeText(texto).then(() => setAviso(dito), () => setAviso('Não consegui copiar. Selecione e copie à mão.'))
    setTimeout(() => setAviso(null), 2500)
  }]
}

function Convite({ codigo, nome, trancada }: { codigo: string; nome: string; trancada: boolean }) {
  const [aviso, copiar] = useCopiar()
  const link = `${location.origin}${location.pathname}#/mesa/${codigo}`
  const convidar = () => {
    if (navigator.share) navigator.share({ title: 'Guilda de Bolso', text: `Entre na mesa ${nome}. Código: ${codigo}`, url: link }).catch(() => {})
    else copiar(link, 'Link copiado')
  }
  return (
    <div className="convite">
      <p>Código da mesa <output aria-label="Código da mesa">{codigo}</output></p>
      <button onClick={convidar}>Convidar</button>
      {(aviso || trancada) && <small role="status">{aviso ?? 'A mesa está trancada: ninguém novo entra.'}</small>}
    </div>
  )
}

function Herois({ mesa }: { mesa: MesaAberta }) {
  const semHeroi = mesa.jogadores.filter((j) => !j.removido && !mesa.personagens.some((p) => p.dono === j.uid))
  const [confirmando, setConfirmando] = useState<'curto' | 'longo' | 'nivel' | null>(null)
  const acoes = {
    curto: { titulo: 'Descanso curto', texto: 'Cada herói recupera metade da vida e parte das habilidades.', botao: 'Descansar', fazer: () => descansarTodos(mesa.codigo, mesa.personagens, 'curto') },
    longo: { titulo: 'Dormir', texto: 'Todos recuperam a vida, as magias e as habilidades. Use no fim de um dia da história.', botao: 'Dormir', fazer: () => descansarTodos(mesa.codigo, mesa.personagens, 'longo') },
    nivel: { titulo: 'Subir de nível', texto: 'Todos sobem um nível, até o 3. Mais vida e poderes novos.', botao: 'Subir de nível', fazer: () => subirTodos(mesa.codigo, mesa.personagens) },
  }
  const a = confirmando && acoes[confirmando]

  return (
    <section>
      <h2>Heróis</h2>
      {!mesa.personagens.length && <p className="vazio">Mande o código para os jogadores. Cada herói aparece aqui assim que for escolhido.</p>}
      <ul className="fichas">{mesa.personagens.map((p) => <Resumo key={p.id} mesa={mesa} p={p} />)}</ul>
      {semHeroi.length > 0 && <p className="explica">Aprendendo a jogar ou escolhendo o herói: {semHeroi.map((j) => j.nome).join(', ')}.</p>}
      {mesa.personagens.length > 0 && (
        <div className="linha">
          <button onClick={() => setConfirmando('curto')}>Descanso curto</button>
          <button onClick={() => setConfirmando('longo')}>Dormir</button>
          <button onClick={() => setConfirmando('nivel')} disabled={mesa.personagens.every((p) => p.nivel === 3)}>Subir de nível</button>
        </div>
      )}
      {a && (
        <Janela titulo={a.titulo} aoFechar={() => setConfirmando(null)}>
          <p>{a.texto}</p>
          <div className="linha">
            <button className="forte" onClick={() => { a.fazer(); setConfirmando(null) }}>{a.botao}</button>
            <button onClick={() => setConfirmando(null)}>Agora não</button>
          </div>
        </Janela>
      )}
    </section>
  )
}

function Resumo({ mesa, p }: { mesa: MesaAberta; p: PersonagemDaMesa }) {
  const f = calcularFicha(p)
  const jogador = mesa.jogadores.find((j) => j.uid === p.dono && !j.removido)
  return (
    <li>
      <span className="palco"><Boneco de={p} tamanho={2} /></span>
      <div className="quem">
        <b>{p.nome}</b>
        <small>{tituloDe(p)}, nível {p.nivel}, {jogador ? `com ${jogador.nome}` : 'sem jogador'}</small>
      </div>
      <dl>
        <div><dt>Armadura</dt><dd>{f.ca}</dd></div>
        {/* 10 + Percepção: o que ele nota sem ninguém rolar dado. */}
        <div><dt>Percepção</dt><dd>{10 + f.pericias.percepcao}</dd></div>
        {f.espacosMax[0] > 0 && <div><dt>Magias</dt><dd><Pontos tem={p.espacos[0] + p.espacos[1]} max={f.espacosMax[0] + f.espacosMax[1]} nome="Espaços de magia" /></dd></div>}
      </dl>
      <ControleDeVida codigo={mesa.codigo} id={p.id} pv={p.pv} max={f.pvMax} nome={p.nome} />
    </li>
  )
}

function Ajustes({ mesa }: { mesa: MesaAberta }) {
  const [aviso, copiar] = useCopiar()
  const [apagando, setApagando] = useState<PersonagemDaMesa | null>(null)
  const ativos = mesa.jogadores.filter((j) => !j.removido)
  return (
    <>
      <section>
        <h2>Jogadores</h2>
        {!mesa.jogadores.length && <p className="vazio">Ninguém entrou ainda.</p>}
        <ul className="lista">
          {mesa.jogadores.map((j) => (
            <li key={j.uid} className="item curto">
              <b>{j.nome}</b>
              <small>{j.removido ? 'Removido da mesa' : mesa.personagens.find((p) => p.dono === j.uid)?.nome ?? 'sem herói'}</small>
              <span className="gasto"><button onClick={() => remover(mesa.codigo, j.uid, !j.removido)} aria-label={`${j.removido ? 'Deixar voltar' : 'Remover'} ${j.nome}`}>{j.removido ? 'Deixar voltar' : 'Remover'}</button></span>
            </li>
          ))}
        </ul>
        <button className="largo" onClick={() => trancar(mesa.codigo, !mesa.trancada)}>{mesa.trancada ? 'Destrancar a mesa' : 'Trancar: ninguém novo entra'}</button>
      </section>
      {mesa.personagens.length > 0 && (
        <section>
          <h2>De quem é cada herói</h2>
          <p className="explica">Se alguém trocou de celular, escolha aqui o novo nome da pessoa.</p>
          <ul className="lista">
            {mesa.personagens.map((p) => (
              <li key={p.id} className="item">
                <b>{p.nome}</b>
                <span className="gasto">
                  <select aria-label={`Jogador de ${p.nome}`} value={ativos.some((j) => j.uid === p.dono) ? p.dono! : ''} onChange={(e) => entregar(mesa.codigo, p.id, e.target.value || null)}>
                    <option value="">Ninguém</option>
                    {ativos.map((j) => <option key={j.uid} value={j.uid} disabled={mesa.personagens.some((o) => o.id !== p.id && o.dono === j.uid)}>{j.nome}</option>)}
                  </select>
                  <button onClick={() => setApagando(p)} aria-label={`Apagar ${p.nome}`}>Apagar</button>
                </span>
                <Contador nome="Poções" valor={p.pocoes} min={0} max={20} aoMudar={(pocoes) => mudarHeroi(mesa.codigo, p.id, { pocoes })} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h2>Chave do mestre</h2>
        <p className="explica">Guarde em um lugar seguro. Com ela você volta a ser o mestre em outro aparelho. Não mostre aos jogadores.</p>
        <p className="chave"><output aria-label="Chave do mestre">{mesa.chave ?? '…'}</output></p>
        <button onClick={() => mesa.chave && copiar(mesa.chave, 'Chave copiada')}>Copiar a chave</button>
        {aviso && <small role="status"> {aviso}</small>}
      </section>
      {apagando && (
        <Janela titulo={`Apagar ${apagando.nome}?`} aoFechar={() => setApagando(null)}>
          <p>A ficha some para sempre. Para só trocar de jogador, use a lista ao lado do nome.</p>
          <div className="linha">
            <button className="forte" onClick={() => { apagarHeroi(mesa.codigo, apagando.id); setApagando(null) }}>Apagar</button>
            <button onClick={() => setApagando(null)}>Cancelar</button>
          </div>
        </Janela>
      )}
    </>
  )
}
