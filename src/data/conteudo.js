// Tudo aqui é inventado: loja, endereço, linhas, editoras, estúdios e personagens.
// Nenhum nome, logo ou personagem de marca real.

export const LOJA = {
  nome: 'Rótula',
  rua: 'Rua das Juntas, 77',
  bairro: 'Vila Peltre',
  horario: [
    ['Terça a sexta', '11h às 20h'],
    ['Sábado', '10h às 19h, troca a partir das 14h'],
    ['Domingo e segunda', 'a bancada descansa'],
  ],
};

// universo da casa: três "editoras" inventadas, cada uma com uma pegada
export const LINHAS = {
  mormaco: { nome: 'Liga do Mormaço', casa: 'Prensa Trovão', tipo: 'super-heróis' },
  ferrugem: { nome: 'Punho de Ferrugem', casa: 'Ficha Dourada', tipo: 'luta de fliperama' },
  quintal: { nome: 'Quintal Torto', casa: 'Desenhos Varal', tipo: 'desenho de sábado' },
};

// paleta das peças (sempre dentro do sistema do site)
const L = '#ff5b14', G = '#0e4a3a', O = '#f3eee3', T = '#14161c', A = '#e9b949', C = '#8fb3a0';

export const FILTROS = [
  ['todos', 'Tudo'],
  ['figure', 'Figures'],
  ['estatua', 'Estátuas'],
  ['vinil', 'Vinil'],
  ['papel', 'HQ e mangá'],
  ['cards', 'Cards'],
];

export const PRODUTOS = [
  { id: 'fagulha', cat: 'figure', nome: 'Fagulha, edição Pose de Capa', linha: 'mormaco', det: 'Escala 1/12, 14 pontos, 3 pares de mãos', preco: 489, arte: { tipo: 'figure', pose: 'capa', c: [L, G, O] }, selo: 'chegou' },
  { id: 'estatico', cat: 'figure', nome: 'Doutor Estático com capa de tecido', linha: 'mormaco', det: 'Escala 1/12, 16 pontos, efeito de raio', preco: 459, arte: { tipo: 'figure', pose: 'vilao', c: [G, T, A] } },
  { id: 'cimento', cat: 'estatua', nome: 'Moça Cimento sobre a laje', linha: 'mormaco', det: 'Resina 1/6, 41 cm, numerada', preco: 1890, arte: { tipo: 'estatua', pose: 'capa', c: [C, T, L] }, selo: 'última' },
  { id: 'tranca', cat: 'figure', nome: 'Tranca, a lutadora da balsa', linha: 'ferrugem', det: 'Escala 1/12, 3 cabeças trocáveis', preco: 529, arte: { tipo: 'figure', pose: 'guarda', c: [A, T, L] } },
  { id: 'turbina', cat: 'estatua', nome: 'Vovó Turbina, golpe especial', linha: 'ferrugem', det: 'Resina 1/8, base com fumaça', preco: 1240, arte: { tipo: 'estatua', pose: 'soco', c: [O, G, L] } },
  { id: 'bolota', cat: 'vinil', nome: 'Bolota e Pipoco, dupla', linha: 'quintal', det: 'Vinil 15 cm, caixa janela', preco: 189, arte: { tipo: 'vinil', c: [L, O, G] }, selo: 'novo' },
  { id: 'capivaral', cat: 'vinil', nome: 'Capivaral de chapéu', linha: 'quintal', det: 'Vinil 20 cm, tiragem de 300', preco: 219, arte: { tipo: 'vinil', c: [A, G, O], orelha: true } },
  { id: 'hq-mormaco', cat: 'papel', nome: 'Liga do Mormaço, números 1 a 6', linha: 'mormaco', det: 'Encadernado capa dura, 164 páginas', preco: 149, arte: { tipo: 'hq', titulo: 'MORMAÇO', c: [L, G, O] } },
  { id: 'garoa', cat: 'papel', nome: 'Lâmina de Garoa, volume 1', linha: 'ferrugem', det: 'Mangá, 192 páginas, leitura oriental', preco: 42, arte: { tipo: 'manga', titulo: 'GAROA', c: [G, O, L] } },
  { id: 'booster', cat: 'cards', nome: 'Duelo de Quintal, caixa fechada', linha: 'quintal', det: '24 boosters de 10 cartas', preco: 360, arte: { tipo: 'booster', c: [L, G, A] } },
  { id: 'deck', cat: 'cards', nome: 'Deck pronto Ferrugem Pesada', linha: 'ferrugem', det: '60 cartas e tapete de papel', preco: 98, arte: { tipo: 'cards', c: [G, L, O] } },
];

const hoje = new Date();
const daquiA = (dias) => new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + dias);

export const PREVENDA = [
  { nome: 'Fagulha, modo Tempestade', linha: 'mormaco', lote: 150, reservado: 113, sinal: 120, preco: 549, chega: daquiA(96), arte: { tipo: 'figure', pose: 'salto', c: [G, L, O] } },
  { nome: 'Tranca contra Vovó Turbina, diorama duplo', linha: 'ferrugem', lote: 80, reservado: 71, sinal: 300, preco: 1590, chega: daquiA(158), arte: { tipo: 'estatua', pose: 'guarda', c: [A, T, L] } },
  { nome: 'Quintal Torto, caixa com 6 vinis', linha: 'quintal', lote: 200, reservado: 64, sinal: 80, preco: 459, chega: daquiA(71), arte: { tipo: 'vinil', c: [O, L, G] } },
];

export const IMPORTADOS = [
  { n: '01', t: 'Manda o link ou a foto', d: 'Qualquer loja de fora, leilão ou feira. Se tiver só a foto da caixa, a gente acha.' },
  { n: '02', t: 'Cota fechada', d: 'Preço, frete, imposto e a nossa parte numa conta só. Sem surpresa na retirada.' },
  { n: '03', t: 'Sinal de 30%', d: 'Com o sinal a gente compra e te manda o comprovante do pedido.' },
  { n: '04', t: 'Rastreio até a alfândega', d: 'Você recebe cada etapa no WhatsApp. Prazo médio de 35 a 60 dias.' },
  { n: '05', t: 'Abre na bancada, com você', d: 'Conferimos janela, bandeja e juntas na sua frente antes de pagar o resto.' },
];

export const SERVICOS = [
  { t: 'Junta frouxa', d: 'Aperto da rótula com verniz ou troca do pino. O boneco volta a segurar a pose.', p: 'R$ 35 por junta' },
  { t: 'Retoque de pintura', d: 'Lascado, desbotado, marca de dedo. Cor batida no tom original.', p: 'a partir de R$ 60' },
  { t: 'Repintura completa', d: 'Lixa, primer, pintura à mão e verniz fosco ou brilhante.', p: 'a partir de R$ 280' },
  { t: 'Base e diorama', d: 'Pedaço de cenário sob medida, da laje ao ringue.', p: 'a partir de R$ 180' },
];

export const PLANOS = [
  { nome: 'Gancho', preco: 89, itens: ['1 vinil ou caixa surpresa', '1 HQ da casa', 'Cupom de 10% na parede'], destaque: false },
  { nome: 'Bandeja', preco: 169, itens: ['1 figure de linha média', '1 HQ e 1 card promocional', 'Reserva antes da pré-venda abrir'], destaque: true },
  { nome: 'Vitrine', preco: 329, itens: ['Figure grande ou estátua pequena', 'Primeiro número de cada lote', 'Lugar guardado na mesa de troca'], destaque: false },
];

// cartas da mesa de troca: força, pose e brilho vão de 1 a 5
export const CARTAS_MESA = [
  { id: 'm1', nome: 'Fagulha', linha: 'mormaco', s: [4, 5, 3], raro: 3, arte: { tipo: 'figure', pose: 'capa', c: [L, G, O] } },
  { id: 'm2', nome: 'Vovó Turbina', linha: 'ferrugem', s: [5, 2, 4], raro: 2, arte: { tipo: 'figure', pose: 'soco', c: [O, G, L] } },
  { id: 'm3', nome: 'Capivaral', linha: 'quintal', s: [1, 4, 5], raro: 1, arte: { tipo: 'vinil', c: [A, G, O], orelha: true } },
  { id: 'm4', nome: 'Moça Cimento', linha: 'mormaco', s: [5, 3, 2], raro: 3, arte: { tipo: 'figure', pose: 'guarda', c: [C, T, L] } },
];
export const CARTAS_SUAS = [
  { id: 's1', nome: 'Doutor Estático', linha: 'mormaco', s: [4, 3, 5], raro: 2, arte: { tipo: 'figure', pose: 'vilao', c: [G, T, A] } },
  { id: 's2', nome: 'Tranca', linha: 'ferrugem', s: [4, 4, 2], raro: 2, arte: { tipo: 'figure', pose: 'guarda', c: [A, T, L] } },
  { id: 's3', nome: 'Pipoco', linha: 'quintal', s: [2, 5, 3], raro: 1, arte: { tipo: 'vinil', c: [L, O, G] } },
];

// as 5 poses do hero (o 3D usa os mesmos índices)
export const POSES = [
  { n: '01', nome: 'Bandeja', d: 'Como sai da caixa: duro, braço colado, pé junto.' },
  { n: '02', nome: 'Guarda', d: 'Ombro, cotovelo e quadril. Base de luta pede junta firme.' },
  { n: '03', nome: 'Salto', d: 'Joelho dobrado sem tombar. É aqui que junta frouxa aparece.' },
  { n: '04', nome: 'Soco carregado', d: 'O abdômen gira e o pulso trava. A catraca segura o peso.' },
  { n: '05', nome: 'Pose de capa', d: 'As 14 no lugar. Agora sim, vai pra estante.' },
];
