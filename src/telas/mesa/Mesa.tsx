import { useEffect, useState } from 'react'
import type { Lancamento } from '../../mesa/lancamento'
import { registrar } from '../../mesa/mesa'
import { esquecer, lembrar } from '../../mesa/recentes'
import type { MesaAberta } from '../../mesa/tipos'
import { useMesa } from '../../mesa/useMesa'
import { Guia } from '../guia/Guia'
import { lerProgresso } from '../guia/progresso'
import { Entrar } from './Entrar'
import { EscolherHeroi } from './EscolherHeroi'
import { Jogador } from './Jogador'
import { Mestre } from './Mestre'
import { PodeEsconder, ProvedorDeRolagem } from './Rolagem'

export default function Mesa({ codigo }: { codigo: string }) {
  const mesa = useMesa(codigo)
  const sumiu = mesa.estado === 'inexistente' || mesa.estado === 'removido'
  useEffect(() => {
    if (sumiu) esquecer(codigo)
  }, [sumiu, codigo])

  switch (mesa.estado) {
    case 'carregando':
      return <Recado titulo="Abrindo a mesa…" />
    case 'inexistente':
      return <Recado titulo="Não achei essa mesa" texto={`Confira o código ${codigo} com o mestre.`} voltar />
    case 'removido':
      return <Recado titulo={mesa.nome} texto="O mestre tirou você desta mesa. Se foi engano, peça para ele deixar você voltar." voltar />
    case 'erro':
      return <Recado titulo="A mesa não abriu" texto={mesa.motivo} voltar />
    case 'fora':
      return <Entrar codigo={codigo} nomeDaMesa={mesa.nome} trancada={mesa.trancada} />
    case 'dentro':
      return <Dentro mesa={mesa} />
  }
}

function Recado({ titulo, texto, voltar }: { titulo: string; texto?: string; voltar?: boolean }) {
  return (
    <main className="mesa porta" aria-busy={!texto}>
      <div role="status">
        <h1>{titulo}</h1>
        {texto && <p>{texto}</p>}
      </div>
      {voltar && <a className="voltar" href="#/">Voltar ao início</a>}
    </main>
  )
}

function Dentro({ mesa }: { mesa: MesaAberta }) {
  const { codigo, nome, papel, uid } = mesa
  useEffect(() => lembrar({ codigo, nome, papel }), [codigo, nome, papel])
  const [aprendeu, setAprendeu] = useState(() => lerProgresso().pronto)
  const meu = mesa.personagens.find((p) => p.dono === uid)
  const eu = papel === 'mestre' ? 'Mestre' : meu?.nome ?? 'Alguém'
  const anotar = (l: Lancamento, pedido?: string) => registrar(codigo, eu, l, pedido)

  if (!mesa.completa) return <Recado titulo="Abrindo a mesa…" />
  // Quem nunca jogou aprende antes de escolher o herói. Quem já tem um não é interrompido.
  if (papel === 'jogador' && !meu && !aprendeu) return <Guia sair={<a className="voltar" href="#/">Início</a>} aoTerminar={() => setAprendeu(true)} />
  return (
    <PodeEsconder value={papel === 'mestre'}>
      <ProvedorDeRolagem aoRolar={(l, escondido, responde) => escondido || anotar(l, responde)}>
        {papel === 'mestre' ? <Mestre mesa={mesa} /> : meu ? <Jogador mesa={mesa} p={meu} anotar={anotar} /> : <EscolherHeroi mesa={mesa} />}
        <Falhas />
      </ProvedorDeRolagem>
    </PodeEsconder>
  )
}

/** Avisa quando algo que já aparecia na tela não pôde ser salvo. */
function Falhas() {
  const [texto, setTexto] = useState<string | null>(null)
  useEffect(() => {
    let relogio = 0
    const ouvir = (e: Event) => {
      setTexto((e as CustomEvent<string>).detail)
      clearTimeout(relogio)
      relogio = window.setTimeout(() => setTexto(null), 5000)
    }
    addEventListener('guilda:falha', ouvir)
    return () => {
      removeEventListener('guilda:falha', ouvir)
      clearTimeout(relogio)
    }
  }, [])
  return texto && <p className="falha" role="alert">{texto}</p>
}
