import { infoPalco } from './sessoes.js';
// Ajuda para se achar: instruções em texto, o que está perto e o que está acontecendo agora.
import { emSP, minutos } from './tempo.js';

const dist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 0.32);
const perto = (arr, v, k) => arr.reduce((m, r) => Math.abs(r[k] - v) < Math.abs(m[k] - v) ? r : m, arr[0]);
const REFERENCIA = ['palco_thunder', 'palco_omelete', 'palco_blast', 'palco_omni', 'artists_valley', 'ccxp_store', 'magic_market', 'ccxplay', 'cosplay_universe', 'fotos_autografos'];

function referencia(p, pontos, ignorar) {
  const refs = pontos.filter(q => REFERENCIA.includes(q.id) && !ignorar.includes(q.id));
  const r = refs.reduce((m, q) => dist(q, p) < dist(m, p) ? q : m, refs[0]);
  return r && dist(r, p) < 0.06 ? r.nome : null;
}

// Caminho pelos corredores (o mesmo desenhado no mapa): sai para o corredor horizontal mais próximo,
// troca de corredor por uma rua com letra e entra no destino.
export function caminho(a, b, mapa) {
  const ya = perto(mapa.ruasH, a.y, 'y').y, yb = perto(mapa.ruasH, b.y, 'y').y;
  if (ya === yb) return [a, { x: a.x, y: ya }, { x: b.x, y: ya }, b];
  const xv = perto(mapa.ruasV, (a.x + b.x) / 2, 'x').x;
  return [a, { x: a.x, y: ya }, { x: xv, y: ya }, { x: xv, y: yb }, { x: b.x, y: yb }, b];
}

const MEZANINO = new Set(['pino-31', 'pino-49', 'pino-50']);
const lado = (d1, d2) => (d1.x * d2.y - d1.y * d2.x) > 0 ? 'direita' : 'esquerda'; // y cresce para baixo
const dir = (p, q) => ({ x: q.x - p.x, y: q.y - p.y });

// Instruções em texto, com esquerda/direita em relação a quem está andando.
export function instrucoes(de, para, mapa, pontos) {
  if (de.id === para.id || dist(de, para) < 0.004) return ['Você já está no destino.'];
  let pts = caminho(de, para, mapa).filter((p, i, a) => i === 0 || i === a.length - 1 || dist(p, a[i - 1]) > 0.008);
  pts = pts.filter((p, i, a) => i === 0 || i === a.length - 1 || Math.abs(dir(a[i - 1], p).x * dir(p, a[i + 1]).y - dir(a[i - 1], p).y * dir(p, a[i + 1]).x) > 1e-7); // tira pontos em linha reta
  const nomeH = y => perto(mapa.ruasH, y, 'y').nome, nomeV = x => perto(mapa.ruasV, x, 'x').nome;
  const ign = [de.id, para.id];
  const primeira = pts.length > 2 && Math.abs(pts[1].x - pts[2].x) < 1e-6 && Math.abs(pts[1].y - pts[2].y) > 1e-6 ? `Rua ${nomeV(pts[1].x)}` : nomeH(pts[1]?.y ?? de.y);
  const passos = [`Comece em ${de.nome} e vá para a ${primeira}.`];
  for (let i = 1; i < pts.length - 3; i++) {
    const a = pts[i], b = pts[i + 1], c = pts[i + 2];
    const naH = Math.abs(a.y - b.y) < 1e-6, rua = naH ? nomeH(a.y) : `Rua ${nomeV(a.x)}`;
    const prox = Math.abs(b.y - c.y) < 1e-6 ? nomeH(b.y) : `Rua ${nomeV(b.x)}`;
    const ref = referencia(b, pontos, ign);
    passos.push(`Siga pela ${rua} e vire à ${lado(dir(a, b), dir(b, c))} na ${prox}${ref ? ` (perto de ${ref})` : ''}.`);
  }
  const u = pts[pts.length - 2], fim = pts[pts.length - 1], antes = pts[pts.length - 3] || de;
  const ultimo = Math.abs(antes.y - u.y) < 1e-6 ? nomeH(u.y) : `Rua ${nomeV(u.x)}`;
  passos.push(`Siga pela ${ultimo} até a altura da Rua ${nomeV(fim.x)}. O destino fica à sua ${lado(dir(antes, u), dir(u, fim))}.`);
  if (MEZANINO.has(para.id)) passos.push('Ele fica no mezanino: suba pelo Portão 4.');
  passos.push(`Chegou: ${para.nome}.`);
  return passos;
}

// Marvel Day (quinta, 3/12): painéis da Marvel, ativações ligadas aos filmes e os lugares da Marvel no mapa.
const MARVEL = /marvel|vingador|avenger|doutor destino|doomsday|x-men|homem-aranha|spider|deadpool|wolverine|steve rogers/i;
export function marvel(ativacoes, palcos) {
  return {
    paineis: palcos.filter(p => p.dia === '03' && MARVEL.test(p.titulo + ' ' + p.descricao)).sort((a, b) => a.ini.localeCompare(b.ini)),
    ativacoes: ativacoes.filter(a => a.dias.includes('03') && MARVEL.test(a.titulo + ' ' + a.descricao)),
    lugares: [{ id: 'pino-14', nome: 'Arena Vingadores: Doutor Destino' }, { id: 'pino-78', nome: 'Marvel Store' }],
  };
}

// Destaques de convidados: aparecem no pino do palco no dia.
const DESTAQUES = [{ nome: 'Jensen Ackles', busca: /Jensen Ackles/i, sub: 'Painel da Amazon Prime: Vought, a Origem' }];
export function destaquesDoDia(dia, palcos) {
  const out = [];
  for (const d of DESTAQUES) for (const p of palcos) if (p.dia === dia && d.busca.test(p.titulo + ' ' + p.descricao))
    out.push({ nome: d.nome, sub: d.sub, dia, ini: p.ini, fim: p.fim, ponto: infoPalco(p.palco).ponto, sessao: p.id, palco: p.palco });
  return out;
}

export function pertoDe(origem, tipo, pontos) {
  const c = pontos.filter(q => q.id.startsWith(tipo + '-'));
  return c.length ? c.reduce((m, q) => dist(q, origem) < dist(m, origem) ? q : m, c[0]) : null;
}

export function brindePerto(origem, ativacoes, estado, dia, pontos) {
  const st = estado.status || {};
  const c = ativacoes.filter(a => a.brinde && a.x !== undefined && a.dias.includes(dia) && !a.janela && st[a.slug] !== 'feito' && st[a.slug] !== 'pular');
  if (!c.length) return null;
  const a = c.reduce((m, q) => dist(q, origem) < dist(m, origem) ? q : m, c[0]);
  const ponto = pontos.reduce((m, q) => dist(q, a) < dist(m, a) ? q : m, pontos[0]);
  return { ativacao: a, ponto };
}

// O que começa em até 30 min ou está rolando agora: janelas de horário e painéis com estrela.
export function acontecendoAgora({ agora, ativacoes, palcos, estado }) {
  const sp = emSP(agora); if (!sp.dia) return [];
  const now = minutos(sp.hora), st = estado.status || {}, estrelas = estado.estrelas || {}, out = [];
  const add = (tipo, ref, ini, fim) => {
    const i = minutos(ini), f = minutos(fim);
    if (now >= f || i - now > 30) return;
    out.push({ tipo, ref, ini, fim, estado: now >= i ? 'agora' : 'embreve', minutos: now >= i ? f - now : i - now });
  };
  for (const a of ativacoes) if (a.janela && a.dias.includes(sp.dia) && st[a.slug] !== 'feito' && st[a.slug] !== 'pular') add('ativacao', a, a.janela.ini, a.janela.fim);
  for (const p of palcos) if (p.dia === sp.dia && estrelas[p.id]) add('painel', p, p.ini, p.fim);
  return out.sort((a, b) => (a.estado === 'agora' ? -1 : 1) - (b.estado === 'agora' ? -1 : 1) || a.minutos - b.minutos);
}

// Evento de agenda (.ics) com alarme 10 min antes: funciona no iPhone e no Android.
export function ics({ titulo, dia, ini, fim, local }) {
  const d = h => `202612${dia}T${h.replace(':', '')}00`;
  const limpo = s => String(s).replace(/[,;\\]/g, m => '\\' + m).replace(/\n/g, ' ');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Cacador CCXP26//PT', 'BEGIN:VEVENT',
    `UID:${dia}${ini.replace(':', '')}-${Math.abs([...titulo].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7))}@cacador-ccxp26`,
    `DTSTAMP:20261129T120000Z`, `DTSTART;TZID=America/Sao_Paulo:${d(ini)}`, `DTEND;TZID=America/Sao_Paulo:${d(fim)}`,
    `SUMMARY:${limpo(titulo)}`, `LOCATION:${limpo('São Paulo Expo, ' + local)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${limpo(titulo)}`, 'TRIGGER:-PT10M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}

// Sessões do Omelete que o site oficial lista com o mesmo tema de um painel do Thunder no mesmo dia.
// Devolve Map(id da sessão do Omelete → sessão do Thunder).
const VAZIAS = new Set(['apresenta', 'ccxp', 'studios', 'com', 'das', 'dos', 'estamos', 'hype', 'uma', 'the', 'feat', 'show', 'by']);
function fichas(t) {
  return t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !VAZIAS.has(w));
}
function parecidas(a, b) {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 2) return false;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length] <= 2;
}
export function espelhos(palcos) {
  const outros = palcos.filter((p) => (p.palco === 'thunder' || p.palco === 'blast') && !/^em breve/i.test(p.titulo))
    .sort((a, b) => (a.palco === 'thunder' ? 0 : 1) - (b.palco === 'thunder' ? 0 : 1));
  const m = new Map();
  for (const o of palcos) {
    if (o.palco !== 'omelete') continue;
    const f = fichas(o.titulo);
    if (f.length < 2) continue;
    const t = outros.find((t) => t.dia === o.dia && (() => { const g = fichas(t.titulo); return f.every((w) => g.some((x) => parecidas(w, x))); })());
    if (t) m.set(o.id, t);
  }
  return m;
}
