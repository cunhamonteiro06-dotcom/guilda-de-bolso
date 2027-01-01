import { apurar, bonusDoTeste, nomeDoTeste, nomesDe } from '../../../mesa/historia'
import { votar } from '../../../mesa/mesa'
import type { MesaAberta, PersonagemDaMesa } from '../../../mesa/tipos'
import { armadura } from '../../../conteudo/equipamento'
import { somarVantagens } from '../../../regras/dados'
import { calcularFicha } from '../../../regras/ficha'
import { useRolar } from '../Rolagem'
import { Urna } from './Urna'

/** O mestre pediu um teste ou abriu uma votação, e este jogador ainda não respondeu. */
export function faltaResponder({ agora: { pedido, votacao }, registro, votos, uid }: MesaAberta, p: PersonagemDaMesa) {
  return (!!pedido?.para.includes(p.id) && !registro.some((r) => r.pedido === pedido.id && r.autor === uid))
    || (!!votacao?.aberta && !votos.some((v) => v.uid === uid && v.votacao === votacao.id))
}

/** O que o mestre está esperando deste jogador. Aparece em qualquer aba até ser respondido. */
export function Chamados({ mesa, p, naCena }: { mesa: MesaAberta; p: PersonagemDaMesa; naCena: boolean }) {
  const { pedido, votacao } = mesa.agora
  const minha = pedido && mesa.registro.findLast((r) => r.pedido === pedido.id && r.autor === mesa.uid)
  const votei = votacao && mesa.votos.some((v) => v.uid === mesa.uid && v.votacao === votacao.id)
  return (
    <>
      {pedido?.para.includes(p.id) && (naCena || !minha) && <TestePedido mesa={mesa} p={p} />}
      {votacao && (naCena || (votacao.aberta && !votei)) && <Votacao mesa={mesa} />}
    </>
  )
}

function TestePedido({ mesa, p }: { mesa: MesaAberta; p: PersonagemDaMesa }) {
  const rolar = useRolar()
  const pedido = mesa.agora.pedido!
  const f = calcularFicha(p)
  const nome = nomeDoTeste(pedido.teste)
  const minha = mesa.registro.findLast((r) => r.pedido === pedido.id && r.autor === mesa.uid)
  const barulho = pedido.teste.id === 'furtividade' && p.armadura && armadura(p.armadura).barulhenta
  return (
    <section className="chamado" aria-label="Teste pedido pelo mestre">
      <h2>{pedido.titulo}</h2>
      {minha ? (
        <p role="status">
          Você tirou <b>{minha.valor}</b> em {nome}.{' '}
          {pedido.cd === null ? 'O mestre vai contar o que aconteceu.' : minha.valor! >= pedido.cd ? 'Conseguiu!' : `Precisava de ${pedido.cd}.`}
        </p>
      ) : (
        <>
          <p>Teste de <b>{nome}</b>.{pedido.cd !== null && <> Precisa tirar <b>{pedido.cd}</b> ou mais.</>}</p>
          <button
            className="forte grande"
            onClick={() => rolar({
              de: 'd20', titulo: nome, bonus: bonusDoTeste(f, pedido.teste), sorte: f.habilidades.includes('sorte'), responde: pedido.id,
              vantagem: somarVantagens(pedido.vantagem, barulho ? 'desvantagem' : 'normal'),
            })}
          >
            Rolar {nome}
          </button>
        </>
      )}
    </section>
  )
}

function Votacao({ mesa }: { mesa: MesaAberta }) {
  const v = mesa.agora.votacao!
  const { votos } = apurar(v, mesa.votos)
  return (
    <section className="chamado" aria-label="Votação">
      <h2>{v.pergunta}</h2>
      <Urna
        pergunta={v.pergunta} aberta={v.aberta} aoVotar={(id) => votar(mesa.codigo, v.id, id)}
        opcoes={v.opcoes.map((o) => {
          const l = votos[o.id]!
          return { id: o.id, texto: o.texto, votos: l.length, quem: nomesDe(l, mesa.jogadores), minha: l.includes(mesa.uid), venceu: v.vencedora === o.id }
        })}
      />
      {v.aberta && <p className="explica">Dá para mudar o voto enquanto o mestre não encerrar.</p>}
    </section>
  )
}
