import { useSyncExternalStore } from 'react'
import { lerCodigo } from './mesa/codigo'

export type Rota = { tela: 'inicio' } | { tela: 'sobre' } | { tela: 'guia' } | { tela: 'criar' } | { tela: 'mesa'; codigo: string }

export function lerRota(hash: string): Rota {
  const [tela, resto] = hash.replace(/^#\/?/, '').split('/')
  if (tela === 'sobre' || tela === 'guia' || tela === 'criar') return { tela }
  if (tela === 'mesa') {
    const codigo = lerCodigo(resto ?? '')
    if (codigo) return { tela, codigo }
  }
  return { tela: 'inicio' }
}

function ouvirHash(aoMudar: () => void) {
  addEventListener('hashchange', aoMudar)
  return () => removeEventListener('hashchange', aoMudar)
}

export function useRota(): Rota {
  return lerRota(useSyncExternalStore(ouvirHash, () => location.hash))
}

export const irPara = (caminho: string) => {
  location.hash = `#/${caminho}`
}
