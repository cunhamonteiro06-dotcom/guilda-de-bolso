import type { FirebaseOptions } from 'firebase/app'

/**
 * O endereço do projeto no Firebase. Não é senha: quem protege os dados é o firestore.rules.
 * Enquanto for null, o site publicado mostra só a página inicial.
 */
export const firebaseConfig: FirebaseOptions | null = null

export const EMULADOR = import.meta.env.VITE_EMULADOR === '1'
export const temServidor = EMULADOR || firebaseConfig !== null
