import type { Aventura } from './tipos'

/** O Sino de Pedrafonte. História original. Por enquanto, o primeiro ato. */
export const SINO: Aventura = {
  id: 'sino',
  titulo: 'O Sino de Pedrafonte',
  comeco: 'praca',
  cenas: [
    {
      id: 'praca',
      ato: 1,
      titulo: 'A praça às escuras',
      lugar: 'praca',
      objetivo: 'Descubram quem levou o sino de Pedrafonte.',
      ler: [
        'É a terceira noite sem o sino. A esta hora a praça devia estar vazia, mas ninguém quer ficar sozinho em casa. As pessoas se juntam em volta da fogueira, falam baixo e olham para a torre.',
        'Por duzentos anos, o sino de Pedrafonte tocou toda noite ao escurecer. Diziam que era só costume. Desde que ele sumiu, os cachorros da vila não param de latir, todos virados para o lado do cemitério.',
        'Uma mulher de xale vermelho atravessa a praça e para na frente de vocês. É Amália, a prefeita. "Vocês são os únicos aqui que não estão tremendo", ela diz. "Tragam o sino de volta. Antes da próxima noite, se puderem."',
      ],
      mestre:
        'Antes de seguir, pergunte a cada jogador: por que o seu herói está na vila esta noite? O segredo: o som do sino mantinha adormecidos os mortos da cripta que fica sob a colina. Amália suspeita, mas tem medo de causar pânico. Quem roubou foram goblins da mata, pagos por um homem encapuzado que ninguém conhece.',
      testes: [
        {
          titulo: 'Perceber que Amália esconde algo',
          teste: { de: 'pericia', id: 'intuicao' },
          cd: 12,
          passou: 'Ela aperta o xale e evita olhar para o cemitério. Se perguntarem com jeito, conta: "Minha avó dizia que o sino não tocava para os vivos."',
          falhou: 'Ela parece apenas cansada e preocupada com a vila.',
        },
        {
          titulo: 'Olhar a torre de longe',
          teste: { de: 'pericia', id: 'percepcao' },
          cd: 10,
          passou: 'A corda do sino ainda balança lá em cima. Foi cortada, e o corte é limpo: usaram uma lâmina boa.',
          falhou: 'Está escuro demais. Só dá para ver que os arcos estão vazios.',
        },
        {
          titulo: 'Conversar com os moradores',
          teste: { de: 'pericia', id: 'persuasao' },
          cd: 12,
          passou: 'Tico, de dez anos, viu "homenzinhos" arrastando uma coisa enorme para a mata. Ninguém tinha acreditado nele.',
          falhou: 'Cada um conta uma história diferente. Um jura que o sino criou asas.',
        },
      ],
      pessoas: [
        { nome: 'Amália', quem: 'Prefeita. Firme, direta e sem dormir há três dias.', fala: 'Eu não peço duas vezes, porque não tenho mais a quem pedir.' },
        { nome: 'Seu Norato', quem: 'Coveiro. Fala pouco e cheira a terra molhada.', fala: 'Lá em cima a terra anda se mexendo. E não sou eu que mexo.' },
        { nome: 'Tico', quem: 'Menino de dez anos, doido para ajudar.', fala: 'Eram três! Ou trinta! Eu contei rápido!' },
      ],
      seJogadores: [
        { se: 'pedirem pagamento', entao: 'Amália oferece 50 moedas de ouro para cada um. Se insistirem, entrega também uma poção de cura (some no painel, em Mesa).' },
        { se: 'resolverem ir dormir', entao: 'Os cachorros param de latir todos ao mesmo tempo. Depois do silêncio vem um grito do cemitério. Vá para a cena do cemitério.' },
        { se: 'quiserem levar moradores junto', entao: 'Ninguém aceita, menos Tico. Amália segura o menino pela gola.' },
      ],
      votacao: {
        pergunta: 'Por onde vocês começam?',
        opcoes: [
          { id: 'torre', texto: 'Subir na torre do sino', vai: 'torre' },
          { id: 'cemiterio', texto: 'Ver o que há no cemitério', vai: 'cemiterio' },
        ],
      },
    },
    {
      id: 'torre',
      ato: 1,
      titulo: 'A torre vazia',
      lugar: 'torre',
      objetivo: 'Procurem pistas de quem esteve na torre.',
      ler: [
        'A porta da torre range e para no meio, emperrada em alguma coisa. Lá dentro está mais frio do que na rua. Uma escada de madeira sobe rente à parede até sumir no escuro.',
        'No meio do chão há um círculo de pedra limpa, sem poeira: é o lugar onde a sombra do sino caía todos os dias. A corda grossa pende lá do alto e termina cortada, na altura dos olhos de vocês.',
        'Nas pedras em volta alguém gravou palavras há muito tempo. E no pó, bem recentes, há marcas de muitos pés. Pés pequenos.',
      ],
      mestre:
        'As pegadas são de goblins. Eles desceram o sino com cordas e o arrastaram para a mata. Um deles deixou cair uma bolsinha com moedas de prata muito antigas, o pagamento do encapuzado: são moedas de duzentos anos atrás, iguais às que se enterravam com os soldados mortos. Não precisa explicar isso agora. Deixe a dúvida no ar.',
      testes: [
        {
          titulo: 'Examinar as pegadas',
          teste: { de: 'pericia', id: 'investigacao' },
          cd: 12,
          passou: 'São goblins, uns seis. Entraram leves e saíram carregando muito peso, na direção da mata. Num canto há uma bolsinha com moedas de prata antigas, frias como gelo.',
          falhou: 'São pés pequenos e descalços. Podem ser crianças, podem ser goblins.',
        },
        {
          titulo: 'Subir a escada quebrada',
          teste: { de: 'pericia', id: 'atletismo' },
          cd: 10,
          passou: 'Lá de cima dá para ver um fio de fumaça no meio da mata, a umas duas horas de caminhada.',
          falhou: 'Um degrau cede. Quem subia cai e perde 1d4 de vida.',
        },
        {
          titulo: 'Ler as palavras na pedra',
          teste: { de: 'pericia', id: 'historia' },
          cd: 13,
          passou: '"Enquanto eu cantar, eles dormem. Se eu calar, que nos perdoem." A última palavra foi raspada, mas ainda dá para ler: perdoem.',
          falhou: 'As letras são de um jeito antigo de escrever. Só dá para entender "cantar" e "dormem".',
        },
      ],
      seJogadores: [
        { se: 'levarem as moedas', entao: 'Elas não esquentam na mão. Os cachorros rosnam para quem as carrega. Anote quem ficou com elas.' },
        { se: 'pedirem para quem é mago ou clérigo olhar o lugar', entao: 'Peça Arcanismo ou Religião, dificuldade 12. O círculo de pedra ainda guarda um resto de magia de proteção, quase no fim.' },
        { se: 'demorarem demais', entao: 'Pela fresta da parede entra um som de terra caindo, vindo do cemitério.' },
      ],
      seguir: [
        { texto: 'Ir ao cemitério, de onde vem o barulho', vai: 'cemiterio' },
        { texto: 'Seguir as pegadas direto para a mata', vai: 'trilha' },
      ],
    },
    {
      id: 'cemiterio',
      ato: 1,
      titulo: 'As covas remexidas',
      lugar: 'cemiterio',
      objetivo: 'Não deixem nada descer até a vila.',
      ler: [
        'O cemitério fica na parte alta da colina, cercado por um muro baixo. A névoa aqui chega até os joelhos. As lápides mais novas estão no lugar. As mais velhas, lá no fundo, estão tortas, como dentes empurrados de baixo para cima.',
        'Seu Norato espera no portão com uma lanterna que treme na mão. Ele aponta para o fundo e não diz nada.',
        'A terra de uma das covas sobe e desce, devagar, como se respirasse. Então uma mão sai de dentro dela. E a mão procura apoio.',
      ],
      mestre:
        'Esta é a primeira luta, e serve para todos aprenderem. Lembre a cada um: no seu turno você pode andar e fazer uma ação. O zumbi é lento, então dá tempo de explicar. Os ratos fogem do buraco e atacam quem estiver perto. Se o grupo apanhar demais, Seu Norato acerta uma pancada de pá em um inimigo.',
      testes: [
        {
          titulo: 'Manter a calma',
          teste: { de: 'resistencia', id: 'sab' },
          cd: 10,
          passou: 'O coração dispara, mas as mãos obedecem.',
          falhou: 'Um arrepio sobe pela espinha. No primeiro turno, este herói ataca com desvantagem.',
        },
        {
          titulo: 'Reconhecer o morto',
          teste: { de: 'pericia', id: 'religiao' },
          cd: 12,
          passou: 'A roupa é um uniforme de soldado, de uns duzentos anos atrás. Ele não quer comer ninguém: está procurando alguma coisa. Luz sagrada o machuca muito.',
          falhou: 'É um morto que anda. Não parece hora de perguntar o nome.',
        },
      ],
      pessoas: [{ nome: 'Seu Norato', quem: 'Coveiro. Agora ele fala, e muito.', fala: 'Esse aí eu nunca enterrei! Já estava aqui antes do meu avô!' }],
      seJogadores: [
        { se: 'tentarem conversar com o morto', entao: 'Ele para por um instante e diz, com voz de areia: "O capitão chamou." Depois volta a atacar.' },
        { se: 'examinarem o corpo depois', entao: 'No peito há uma insígnia de prata com um escudo partido ao meio. É do mesmo metal das moedas da torre.' },
        { se: 'quiserem descansar antes de seguir', entao: 'Seu Norato oferece café na casinha dele. Dê um descanso curto pelo painel, em Heróis.' },
      ],
      inimigos: [
        { monstro: 'zumbi', quantos: [1, 1, 2], quando: 'Sai da cova logo no começo.' },
        { monstro: 'rato-gigante', quantos: [1, 2, 2], quando: 'Começam escondidos. Revele no segundo turno, saindo do buraco.', oculto: true },
      ],
      seguir: [
        { texto: 'Seguir o rastro dos ladrões na mata', vai: 'trilha' },
        { texto: 'Voltar e olhar a torre', vai: 'torre' },
      ],
    },
    {
      id: 'trilha',
      ato: 1,
      titulo: 'A trilha na mata',
      lugar: 'trilha',
      objetivo: 'Sigam o rastro do sino antes que amanheça.',
      ler: [
        'A mata começa de repente, como uma parede. Uma trilha foi aberta à força no meio das árvores: galhos quebrados, musgo arrancado e um sulco fundo na lama. Por aqui arrastaram alguma coisa muito pesada.',
        'Quanto mais vocês avançam, menos se ouve. Não há grilos nem sapos. Só os passos de vocês.',
        'E então, bem longe, abafado pelas folhas, um som que todos na vila conhecem. Uma batida só, rouca, de metal. O sino.',
      ],
      mestre:
        'Os goblins bateram no sino sem querer, e a batida fez a mata inteira se calar. Dois ou três deles vigiam a trilha do alto das árvores. São medrosos: se o primeiro cair, os outros tentam negociar ou fugir. O que o grupo escolher aqui muda a chegada ao acampamento.',
      testes: [
        {
          titulo: 'Seguir o rastro',
          teste: { de: 'pericia', id: 'sobrevivencia' },
          cd: 10,
          passou: 'O grupo avança sem se perder e encontra um atalho. Quem passou no teste vê os vigias primeiro.',
          falhou: 'Vocês andam em círculo por uma hora. Os vigias veem o grupo chegar.',
        },
        {
          titulo: 'Notar os vigias nas árvores',
          teste: { de: 'pericia', id: 'percepcao' },
          cd: 13,
          passou: 'Um galho se mexe contra o vento. Há olhos amarelos lá em cima.',
          falhou: 'Uma flecha acerta o tronco ao lado da sua cabeça. Foi aviso, ou foi pontaria ruim.',
        },
      ],
      pessoas: [{ nome: 'Pinga', quem: 'Goblin vigia. Valente até alguém olhar de volta.', fala: 'Parado! Tem cem de nós aqui! Quer dizer, três! Mas três dos grandes!' }],
      seJogadores: [
        { se: 'capturarem um goblin', entao: 'Ele fala rápido: o chefe se chama Casca, e quem pagou foi "um homem que não respira". Ele está com mais medo desse homem do que de vocês.' },
        { se: 'oferecerem comida ou dinheiro', entao: 'Peça Persuasão, dificuldade 10. Por um pão e uma moeda, Pinga mostra o caminho e finge que não viu ninguém.' },
        { se: 'fugirem da luta', entao: 'Os goblins comemoram alto demais e não perseguem. O grupo pode dar a volta.' },
      ],
      inimigos: [{ monstro: 'goblin', quantos: [2, 2, 3], quando: 'Atiram do alto das árvores, a 12 metros.' }],
      fim: 'Entre as árvores aparece o brilho de muitas fogueiras, e no meio delas a sombra de um sino. Diga aos jogadores: "É aqui que a noite de hoje termina." O segundo ato começa neste ponto.',
    },
  ],
}

export const cena = (id: string) => SINO.cenas.find((c) => c.id === id)
