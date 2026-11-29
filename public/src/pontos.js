import { NOME_ICONE } from './util.js';

// Catálogo de lugares que existem no mapa oficial: os 88 números, palcos e áreas, e os serviços.
const AREAS = ['palco_thunder', 'palco_omelete', 'palco_blast', 'palco_omni', 'guilda', 'magic_market', 'artists_valley', 'ccxp_store', 'ccxplay', 'cosplay_universe', 'fotos_autografos', 'fotos_creators', 'lounge_creators'];
const SERV = ['banheiro', 'hidratacao', 'alimentacao', 'posto_medico', 'guarda_volumes', 'informacoes', 'bilheteria', 'espaco_familia', 'descompressao', 'acolhimento', 'achados_perdidos', 'atendimento'];
const PALAVRAS = { hidratacao: 'água bebedouro', alimentacao: 'comida lanche', banheiro: 'wc', posto_medico: 'médico enfermaria' };

const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const dist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 0.32);

export function listarPontos(mapa, ativacoes) {
  const marcas = {};
  for (const a of ativacoes) if (typeof a.estande === 'number') (marcas[a.estande] ??= new Set()).add(a.marca);
  const out = [];
  for (const [n, lista] of Object.entries(mapa.pinos)) {
    const info = mapa.nomes?.[n] || { nome: '', cat: '' };
    const extra = marcas[n] ? [...marcas[n]].filter(m => !norm(info.nome).includes(norm(m).slice(0, 5))) : [];
    const nome = info.cat === 'acesso' ? info.nome : `Estande ${n}, ${info.nome}${extra.length ? ' (' + extra.join(', ') + ')' : ''}`;
    lista.forEach((p, i) => out.push({ id: lista.length > 1 && i ? `pino-${n}-${i}` : 'pino-' + n, nome, tipo: info.cat === 'acesso' ? 'acesso' : 'estande', x: p.x, y: p.y, busca: norm(nome + ' ' + extra.join(' ')) }));
  }
  for (const k of AREAS) { const p = mapa.icones[k]; if (p) out.push({ id: k, nome: NOME_ICONE[k], tipo: 'area', x: p.x, y: p.y, busca: norm(NOME_ICONE[k]) }); }
  const estandes = out.filter(p => p.tipo === 'estande');
  for (const k of SERV) [].concat(mapa.icones[k] || []).forEach((p, i) => {
    const perto = estandes.reduce((m, e) => dist(e, p) < dist(m, p) ? e : m, estandes[0]);
    const nome = `${NOME_ICONE[k]}, perto do ${perto.id.replace('pino-', 'estande ').replace(/-\d+$/, '')}`;
    out.push({ id: `${k}-${i}`, nome, tipo: 'servico', x: p.x, y: p.y, busca: norm(nome + ' ' + (PALAVRAS[k] || '')) });
  });
  return out;
}

export const maisProximo = (pontos, p) => pontos.reduce((m, q) => dist(q, p) < dist(m, p) ? q : m, pontos[0]);

export function buscarPontos(pontos, q) {
  const t = norm(q.trim());
  if (!t) return pontos;
  const ordem = { area: 0, estande: 1, acesso: 2, servico: 3 };
  return pontos.filter(p => p.busca.includes(t))
    .sort((a, b) => (b.busca.startsWith(t) - a.busca.startsWith(t)) || ordem[a.tipo] - ordem[b.tipo] || a.nome.localeCompare(b.nome));
}
