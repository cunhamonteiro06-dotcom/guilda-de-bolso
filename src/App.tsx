import { useRota } from './rota'
import { Inicio } from './telas/Inicio'
import { Sobre } from './telas/Sobre'

export function App() {
  const rota = useRota()
  switch (rota.tela) {
    case 'inicio':
      return <Inicio />
    case 'sobre':
      return <Sobre />
  }
}
