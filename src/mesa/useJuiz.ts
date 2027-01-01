import { useEffect, useRef } from 'react'
import { atender } from './luta'
import type { MesaAberta } from './tipos'

/**
 * O aparelho do mestre atende os pedidos dos jogadores, um de cada vez e na ordem. Um pedido que
 * falhou por falta de sinal fica na fila e é tentado de novo.
 */
export function useJuiz(mesa: MesaAberta) {
  const agora = useRef(mesa)
  agora.current = mesa
  const ocupado = useRef(false)
  useEffect(() => {
    if (mesa.papel !== 'mestre' || ocupado.current || !mesa.pedidos.length) return
    ocupado.current = true
    void (async () => {
      const feitos = new Set<string>()
      for (let falhas = 0; falhas < 20; ) {
        const p = agora.current.pedidos.find((x) => !feitos.has(x.id))
        if (!p) break
        try {
          await atender(agora.current, p)
          feitos.add(p.id)
        } catch (e) {
          console.error(e)
          falhas++
          await new Promise((r) => setTimeout(r, 1500))
        }
      }
      ocupado.current = false
    })()
  }, [mesa.papel, mesa.pedidos])
}
