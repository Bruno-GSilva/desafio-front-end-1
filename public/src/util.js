export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Markdown mínimo do site: **negrito** e quebras de linha.
export const md = s => esc(s).replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, (_, t, u) => `<a href="${u}" target="_blank" rel="noopener">${t.replace(/^https:\/\//, '').replace(/\/$/, '')}</a>`).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n{2,}/g, '<br><br>').replace(/\n/g, '<br>');

export const NOME_ICONE = {
  guilda: 'Guilda CCXP (dentro do Magic Market)', magic_market: 'Magic Market', palco_thunder: 'Palco Thunder', palco_omelete: 'Palco Omelete',
  palco_blast: 'Palco Blast!', palco_omni: 'Palco Omni', artists_valley: "Artists' Valley", ccxp_store: 'CCXP Store', ccxplay: 'CCXPlay',
  cosplay_universe: 'Cosplay Universe', fotos_autografos: 'Fotos & Autógrafos', fotos_creators: 'Fotos & Autógrafos Creators & Universe',
  lounge_creators: 'Lounge Creators', banheiro: 'Banheiro', hidratacao: 'Ponto de hidratação', posto_medico: 'Posto médico',
  alimentacao: 'Praça de alimentação', guarda_volumes: 'Guarda-volumes', informacoes: 'Balcão de informações', achados_perdidos: 'Achados e perdidos',
  acolhimento: 'Ponto de acolhimento', atendimento: 'Atendimento ao cliente', bilheteria: 'Bilheteria e credenciais', espaco_familia: 'Espaço família',
  descompressao: 'Sala de descompressão', fumantes: 'Área para fumantes',
};

const MEZANINO = new Set([31, 49, 50]);
const ESQUERDA = new Set([6, 9, 10, 11, 12]);

// "Estande 35, Rua 2 com Rua D" a partir da posição no mapa.
export function local(a, mapa) {
  if (a.estande === null || a.estande === undefined) return 'Local não informado no mapa oficial';
  if (typeof a.estande === 'string') return NOME_ICONE[a.estande] || a.estande;
  const n = a.estande;
  if (MEZANINO.has(n)) return `Estande ${n}, mezanino (suba pelo Portão 4)`;
  if (ESQUERDA.has(n)) return `Estande ${n}, área do castelo (lado esquerdo)`;
  if (a.x === undefined) return `Estande ${n}`;
  const h = mapa.ruasH.reduce((m, r) => Math.abs(r.y - a.y) < Math.abs(m.y - a.y) ? r : m);
  const v = mapa.ruasV.reduce((m, r) => Math.abs(r.x - a.x) < Math.abs(m.x - a.x) ? r : m);
  return `Estande ${n}, ${h.nome} com Rua ${v.nome}`;
}

export const tituloCurto = a => {
  let t = a.titulo.replace(/^\d\d\/\d\d \| \d\d:\d\d às \d\d:\d\d \| /, '');
  const m = a.marca.toLowerCase();
  if (t.toLowerCase().startsWith(m + ' - ')) t = t.slice(m.length + 3);
  return t;
};

// Logo oficial da marca do estande (página de marcas da CCXP), se houver.
export function logoDe(estande, mapa) {
  const n = mapa.nomes?.[String(estande)];
  return n?.logo ? { src: n.logo, claro: n.claro, marca: n.marca } : null;
}
export const blocoLogo = (l, cls = 'logo') => l ? `<div class="${cls}${l.claro ? ' escuro' : ''}"><img src="${esc(l.src)}" alt="${esc(l.marca)}" loading="lazy"></div>` : '';
