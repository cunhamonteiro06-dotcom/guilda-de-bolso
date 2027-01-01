import { getApps, initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInAnonymously } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore'
import { EMULADOR, firebaseConfig } from './config'

export interface Ligacao {
  db: Firestore
  uid: string
}

let pedido: Promise<Ligacao> | undefined

/** Liga no servidor e identifica o aparelho, sem cadastro. A identidade fica guardada no navegador. */
export function ligar(): Promise<Ligacao> {
  pedido ??= (async () => {
    const novo = getApps().length === 0
    const app = novo ? initializeApp(firebaseConfig ?? { projectId: 'demo-guilda', apiKey: 'emulador' }) : getApps()[0]!
    const auth = getAuth(app)
    const db = getFirestore(app)
    if (EMULADOR && novo) {
      connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
      connectFirestoreEmulator(db, '127.0.0.1', 8080)
    }
    await auth.authStateReady()
    const pessoa = auth.currentUser ?? (await signInAnonymously(auth)).user
    return { db, uid: pessoa.uid }
  })()
  // Uma falha de rede não pode ficar guardada: a próxima tentativa começa de novo.
  pedido.catch(() => (pedido = undefined))
  return pedido
}
