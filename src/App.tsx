import { lazy, Suspense } from 'react'
import { temServidor } from './mesa/config'
import { useRota } from './rota'
import { Inicio } from './telas/Inicio'
import { Sobre } from './telas/Sobre'

const Guia = lazy(() => import('./telas/guia/Guia'))
// O Firebase é pesado: só vem quando alguém abre ou cria uma mesa.
const Criar = lazy(() => import('./telas/mesa/Criar'))
const Mesa = lazy(() => import('./telas/mesa/Mesa'))

export function App() {
  const rota = useRota()
  if (rota.tela === 'sobre') return <Sobre />
  if (rota.tela === 'guia') return <Suspense fallback={<main className="mesa porta" aria-busy="true"><h1>Abrindo o guia…</h1></main>}><Guia /></Suspense>
  if (rota.tela === 'inicio' || !temServidor) return <Inicio />
  return (
    <Suspense fallback={<main className="mesa porta" aria-busy="true"><h1>Abrindo a mesa…</h1></main>}>
      {rota.tela === 'criar' ? <Criar /> : <Mesa key={rota.codigo} codigo={rota.codigo} />}
    </Suspense>
  )
}
