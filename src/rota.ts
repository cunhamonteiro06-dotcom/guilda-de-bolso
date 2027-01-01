import { useSyncExternalStore } from 'react'

export type Rota = { tela: 'inicio' } | { tela: 'sobre' }

export function lerRota(hash: string): Rota {
  const caminho = hash.replace(/^#\/?/, '')
  if (caminho === 'sobre') return { tela: 'sobre' }
  return { tela: 'inicio' }
}

function ouvirHash(aoMudar: () => void) {
  addEventListener('hashchange', aoMudar)
  return () => removeEventListener('hashchange', aoMudar)
}

export function useRota(): Rota {
  return lerRota(useSyncExternalStore(ouvirHash, () => location.hash))
}
