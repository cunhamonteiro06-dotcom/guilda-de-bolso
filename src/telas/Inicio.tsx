import { Vista } from '../arte/Vista'

export function Inicio() {
  return (
    <main className="inicio">
      <Vista descricao="Praça de uma vila à noite, cercada pela mata. Quatro aventureiros se aquecem na fogueira. Atrás deles, a torre do sino está vazia." />
      <div className="inicio-texto">
        <h1>Guilda de Bolso</h1>
        <p>RPG de mesa no celular. Um de vocês conta a história, os outros vivem a aventura.</p>
        <p className="aviso">A mesa está sendo montada. Em breve você cria a sua e chama os amigos por aqui.</p>
        <a href="#/sobre">Sobre o jogo</a>
      </div>
    </main>
  )
}
