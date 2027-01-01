import { Paisagem } from '../arte/Paisagem'

export function Inicio() {
  return (
    <main className="inicio">
      <div className="inicio-cena">
        <Paisagem descricao="Quatro aventureiros caminham ao entardecer até uma vila. No alto da colina, a torre do sino está vazia." />
        <div className="inicio-texto">
          <h1>Guilda de Bolso</h1>
          <p>RPG de mesa no celular. Um de vocês conta a história, os outros vivem a aventura.</p>
        </div>
      </div>
      <footer className="inicio-rodape">
        <p>
          <strong>A mesa está sendo montada.</strong> Em breve você cria a sua e chama os amigos por aqui.
        </p>
        <a href="#/sobre">Sobre o jogo</a>
      </footer>
    </main>
  )
}
