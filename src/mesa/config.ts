import type { FirebaseOptions } from 'firebase/app'

export const EMULADOR = import.meta.env.VITE_EMULADOR === '1'

/**
 * O endereço do projeto no Firebase. Não é senha: quem protege os dados é o firestore.rules.
 * Se for null, o site publicado mostra só a página inicial.
 */
const PUBLICADO: FirebaseOptions | null = {
  apiKey: 'AIzaSyBJxTL6WD7wz1ql8ahxTWeplNvoQO1zWns',
  authDomain: 'rpg-4b74e.firebaseapp.com',
  projectId: 'rpg-4b74e',
  storageBucket: 'rpg-4b74e.firebasestorage.app',
  messagingSenderId: '669652650820',
  appId: '1:669652650820:web:f4d592d43b8d306cf36511',
}

// Nos emuladores vale sempre um projeto de mentira: um teste nunca chega ao banco de verdade.
export const firebaseConfig: FirebaseOptions | null = EMULADOR ? { projectId: 'demo-guilda', apiKey: 'emulador' } : PUBLICADO
export const temServidor = firebaseConfig !== null
