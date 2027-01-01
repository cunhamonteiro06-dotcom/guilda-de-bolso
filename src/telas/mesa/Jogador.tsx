import { useState } from 'react'
import { tituloDe } from '../../conteudo/criar'
import type { Lancamento } from '../../mesa/lancamento'
import type { MesaAberta, PersonagemDaMesa } from '../../mesa/tipos'
import { calcularFicha } from '../../regras/ficha'
import { ControleDeVida } from './ControleDeVida'
import { Dados } from './Dados'
import { Acoes, Poderes } from './Ficha'
import { Grupo } from './Grupo'
import { CenaDoJogador } from './historia/CenaDoJogador'
import { Chamados } from './historia/Chamados'
import { Abas, Boneco } from './pecas'
import { Registro } from './Registro'

export function Jogador({ mesa, p, anotar }: { mesa: MesaAberta; p: PersonagemDaMesa; anotar: (l: Lancamento) => void }) {
  const [aba, setAba] = useState('cena')
  const f = calcularFicha(p)
  return (
    <main className="mesa jogo">
      <header className="heroi">
        <span className="palco"><Boneco de={p} /></span>
        <div>
          <h1>{p.nome}</h1>
          <p>{tituloDe(p)}, nível {p.nivel}</p>
          <dl>
            <div><dt>Armadura</dt><dd>{f.ca}</dd></div>
            <div><dt>Anda</dt><dd>{f.deslocamento * 1.5} m</dd></div>
          </dl>
        </div>
        <ControleDeVida codigo={mesa.codigo} id={p.id} pv={p.pv} max={f.pvMax} nome={p.nome} />
        {p.pv === 0 && <p className="caido" role="status">Você caiu! Um amigo pode levantar você com cura ou poção.</p>}
      </header>
      <Abas
        antes={<Chamados mesa={mesa} p={p} naCena={aba === 'cena'} />}
        atual={aba} aoMudar={setAba}
        abas={[
          { id: 'cena', nome: 'Cena', conteudo: <CenaDoJogador mesa={mesa} /> },
          { id: 'acoes', nome: 'Ações', conteudo: <Acoes p={p} /> },
          { id: 'poderes', nome: f.conjuracao ? 'Magias' : 'Poderes', conteudo: <Poderes codigo={mesa.codigo} p={p} anotar={anotar} /> },
          { id: 'dados', nome: 'Dados', conteudo: <Dados /> },
          { id: 'mesa', nome: 'Mesa', conteudo: <><Grupo mesa={mesa} /><section><h2>Registro</h2><Registro registro={mesa.registro} /></section></> },
        ]}
      />
      <aside className="lado"><h2>Registro</h2><Registro registro={mesa.registro} /></aside>
    </main>
  )
}
