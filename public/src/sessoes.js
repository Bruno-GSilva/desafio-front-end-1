// Seções da programação oficial: nome, onde fica no mapa e quanto tempo de fila sugerir.
export const PALCOS = {
  thunder: { nome: 'Palco Thunder', curto: 'Thunder', ponto: 'palco_thunder', fila: 120 },
  omelete: { nome: 'Palco Omelete', curto: 'Omelete', ponto: 'palco_omelete', fila: 60 },
  blast: { nome: 'Palco Blast!', curto: 'Blast!', ponto: 'palco_blast', fila: 30 },
  universe: { nome: 'Palco Universe', curto: 'Universe', ponto: 'pino-13', fila: 30 },
  magic: { nome: 'Palco Magic', curto: 'Magic', ponto: 'pino-12', fila: 30 },
  omni: { nome: 'Palco Omni', curto: 'Omni', ponto: 'palco_omni', fila: 30 },
  chiaroscuro: { nome: 'Palco Chiaroscuro (estande 54)', curto: 'Chiaroscuro', ponto: 'pino-54', fila: 15 },
  fa: { nome: 'Fotos & Autógrafos', curto: 'Fotos & Autógrafos', ponto: 'fotos_autografos', fila: 15, paralelo: true },
  creators: { nome: 'Fotos & Autógrafos Creators', curto: 'Creators', ponto: 'fotos_creators', fila: 15, paralelo: true },
  valley: { nome: "Artists' Valley (autógrafos)", curto: "Artists' Valley", ponto: 'artists_valley', fila: 30, paralelo: true },
  rpg: { nome: 'Dimensão RPG (estande 9)', curto: 'RPG', ponto: 'pino-9', fila: 20, paralelo: true },
};

export const infoPalco = (p) => PALCOS[p] || { nome: p, curto: p, ponto: null, fila: 30 };
export const filaPadrao = (p) => infoPalco(p).fila;

const norm = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Busca por convidado, artista ou painel em todas as seções e dias.
export function buscarSessoes(palcos, q) {
  const termos = norm(q).split(/\s+/).filter((t) => t.length >= 2);
  if (!termos.length) return [];
  return palcos
    .filter((s) => { const t = norm(`${s.titulo} ${s.descricao} ${s.convidado || ''} ${s.mestre || ''}`); return termos.every((w) => t.includes(w)); })
    .sort((a, b) => (a.dia + a.ini).localeCompare(b.dia + b.ini) || a.palco.localeCompare(b.palco));
}
