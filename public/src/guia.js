import { infoPalco } from './sessoes.js';
// Ajuda para se achar: instruções em texto, o que está perto e o que está acontecendo agora.
import { emSP, minutos } from './tempo.js';

let FY = 0.32; // altura/largura do desenho; o mapa plano manda o seu (fatorY)
const dist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * FY);
const perto = (arr, v, k) => arr.reduce((m, r) => Math.abs(r[k] - v) < Math.abs(m[k] - v) ? r : m, arr[0]);
const REFERENCIA = ['palco_thunder', 'palco_omelete', 'palco_blast', 'palco_omni', 'artists_valley', 'ccxp_store', 'magic_market', 'ccxplay', 'cosplay_universe', 'fotos_autografos'];

function referencia(p, pontos, ignorar) {
  const refs = pontos.filter(q => REFERENCIA.includes(q.id) && !ignorar.includes(q.id));
  const r = refs.reduce((m, q) => dist(q, p) < dist(m, p) ? q : m, refs[0]);
  return r && dist(r, p) < 0.06 ? r.nome : null;
}

// Caminho pelas ruas de terra do mapa (grade `andar`, gerada por scripts/build_andar.py): A* em 4 direções,
// com custo maior perto da borda dos quarteirões (fica no meio da rua) e para cada curva (evita zigue-zague).
const grades = new WeakMap();
function grade(mapa) {
  if (!mapa.andar) return null;
  let g = grades.get(mapa);
  if (g) return g;
  const { w, h } = mapa.andar;
  const bits = (b64) => {
    const bin = typeof atob === 'function' ? atob(b64) : Buffer.from(b64, 'base64').toString('binary'), o = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) o[i] = (bin.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1;
    return o;
  };
  const rua = bits(mapa.andar.b64), livre = mapa.andar.dentro ? bits(mapa.andar.dentro) : rua;
  // distância (em células) até a beira da rua, até 4
  const borda = new Uint8Array(w * h).fill(4), fila = [];
  for (let i = 0; i < w * h; i++) if (!rua[i]) { borda[i] = 0; fila.push(i); }
  for (let k = 0; k < fila.length; k++) {
    const i = fila[k], x = i % w, d = borda[i] + 1;
    if (d >= 4) continue;
    for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < w * h && borda[j] > d) { borda[j] = d; fila.push(j); }
  }
  g = { w, h, livre, rua, borda };
  grades.set(mapa, g);
  return g;
}
function celulaLivre(g, p) {
  const cx = Math.max(0, Math.min(g.w - 1, Math.floor(p.x * g.w))), cy = Math.max(0, Math.min(g.h - 1, Math.floor(p.y * g.h)));
  if (g.livre[cy * g.w + cx]) return cy * g.w + cx;
  let melhor = -1, md = Infinity;
  for (let r = 1; r < 40 && melhor < 0; r++)
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const x = cx + dx, y = cy + dy;
      if (x < 0 || y < 0 || x >= g.w || y >= g.h || !g.livre[y * g.w + x]) continue;
      const d = dx * dx + dy * dy;
      if (d < md) { md = d; melhor = y * g.w + x; }
    }
  return melhor;
}
// inis/fims: listas de células (o mapa plano usa as portas dos quatro lados do estande); `extra` = custo de partir de cada uma
function aEstrela(g, inis, fims, extra = []) {
  const { w, livre, rua, borda } = g, N = w * g.h * 4, CURVA = 6, FORA = 6, BEIRA = 2.5; // beira da rua custa mais: a linha fica no meio
  const custo = new Float64Array(N).fill(Infinity), veio = new Int32Array(N).fill(-1);
  const alvo = new Set(fims), heur = (i) => { let m = Infinity; for (const f of fims) m = Math.min(m, Math.abs(i % w - f % w) + Math.abs(Math.floor(i / w) - Math.floor(f / w))); return m; };
  const heap = []; // [f, estado]
  const push = (f, s) => { heap.push([f, s]); let k = heap.length - 1; while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const t = heap[0], u = heap.pop(); if (heap.length) { heap[0] = u; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return t; };
  const DX = [1, -1, 0, 0], DY = [0, 0, 1, -1];
  inis.forEach((ini, k) => { for (let d = 0; d < 4; d++) { custo[ini * 4 + d] = extra[k] || 0; push((extra[k] || 0) + heur(ini), ini * 4 + d); } });
  let achou = -1;
  while (heap.length) {
    const [f, s] = pop(), i = s >> 2, d = s & 3;
    if (f - heur(i) > custo[s] + 1e-6) continue;
    if (alvo.has(i)) { achou = s; break; }
    const x = i % w, y = (i - x) / w;
    for (let nd = 0; nd < 4; nd++) {
      const nx = x + DX[nd], ny = y + DY[nd];
      if (nx < 0 || ny < 0 || nx >= w || ny >= g.h) continue;
      const j = ny * w + nx;
      if (!livre[j]) continue;
      const c = custo[s] + (rua[j] ? 1 + (4 - borda[j]) * BEIRA : FORA) + (nd !== d ? CURVA : 0), ns = j * 4 + nd;
      if (c < custo[ns]) { custo[ns] = c; veio[ns] = s; push(c + heur(j), ns); }
    }
  }
  if (achou < 0) return null;
  const cel = [];
  for (let s = achou; s >= 0; s = veio[s]) { const i = s >> 2; if (cel[cel.length - 1] !== i) cel.push(i); }
  return cel.reverse();
}
const memo = new Map();
// Portas de um estande no mapa plano: a primeira célula de rua em cada direção (cima, baixo, lados),
// só as que não ficam muito mais longe que a mais perto. Devolve [células, custo extra de cada uma].
const portasMapa = new WeakMap();
function portas(g, p, mapa) {
  // portas calculadas do desenho (scripts/novo_mapa.py): o meio dos lados do próprio estande que dão para a rua
  if (mapa?.portas) {
    let idx = portasMapa.get(mapa);
    if (!idx) { idx = new Map(mapa.portas.map(e => [e.x + ',' + e.y, e.portas])); portasMapa.set(mapa, idx); }
    const l = idx.get(p.x + ',' + p.y);
    if (l) {
      const cel = l.map(([x, y]) => celulaLivre(g, { x, y })).filter(c => c >= 0);
      const d = l.map(([x, y]) => Math.hypot(x - p.x, (y - p.y) * FY) * g.w), min = Math.min(...d);
      if (cel.length === l.length) return [cel, d.map(v => (v - min) * 1.5)];
    }
  }
  const cx = Math.max(0, Math.min(g.w - 1, Math.floor(p.x * g.w))), cy = Math.max(0, Math.min(g.h - 1, Math.floor(p.y * g.h)));
  const achadas = [];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
    for (let k = 0; k < 60; k++) {
      const x = cx + dx * k, y = cy + dy * k; if (x < 0 || y < 0 || x >= g.w || y >= g.h) break;
      if (g.rua[y * g.w + x]) { achadas.push([y * g.w + x, k * (dx ? 1 : g.h / g.w / 0.3)]); break; } // distância em escala parecida nos dois eixos
    }
  if (!achadas.length) { const c = celulaLivre(g, p); return c < 0 ? [[], []] : [[c], [0]]; }
  const min = Math.min(...achadas.map(a => a[1])), boas = achadas.filter(a => a[1] <= min * 1.8 + 3);
  return [boas.map(a => a[0]), boas.map(a => (a[1] - min) * 1.5)];
}
export function caminho(a, b, mapa) {
  const g = grade(mapa); FY = mapa.fatorY ?? 0.32;
  if (!g) return [a, b];
  let cel;
  // só pela rua, saindo pela porta do estande: mapa plano ou mapa com `soRua` (fundo simplificado em 3D)
  if (mapa.estilo === 'plano' || mapa.soRua) {
    const [pa, ea] = portas(g, a, mapa), [pb] = portas(g, b, mapa);
    if (!pa.length || !pb.length) return [a, b];
    const chave = 'p' + pa.join(',') + ':' + pb.join(',');
    cel = memo.get(chave);
    if (!cel) { cel = aEstrela(g, pa, pb, ea) || [pa[0], pb[0]]; if (memo.size > 400) memo.clear(); memo.set(chave, cel); }
  } else {
    const ca = celulaLivre(g, a), cb = celulaLivre(g, b);
    if (ca < 0 || cb < 0) return [a, b];
    const chave = ca + ':' + cb;
    cel = memo.get(chave);
    if (!cel) { cel = aEstrela(g, [ca], [cb]) || [ca, cb]; if (memo.size > 400) memo.clear(); memo.set(chave, cel); }
  }
  const pt = (i) => ({ x: (i % g.w + 0.5) / g.w, y: (Math.floor(i / g.w) + 0.5) / g.h });
  // só os cantos: tira as células em linha reta
  const cantos = cel.filter((c, k) => k === 0 || k === cel.length - 1 || ((cel[k - 1] % g.w === c % g.w) !== (c % g.w === cel[k + 1] % g.w)));
  if (mapa.estilo === 'plano') return cantos.map(pt);
  return [a, ...cantos.map(pt), b];
}

const MEZANINO = new Set(['pino-31', 'pino-49', 'pino-50']);
const lado = (d1, d2) => (d1.x * d2.y - d1.y * d2.x) > 0 ? 'direita' : 'esquerda'; // y cresce para baixo
const dir = (p, q) => ({ x: q.x - p.x, y: q.y - p.y });

// Instruções em texto, com esquerda/direita em relação a quem está andando.
const LIMITES = { portoes: 0.76, ruaTol: 0.03, vMin: 0.25, vMax: 0.75 }; // mapa ilustrado; o plano manda os seus
function nomeTrecho(p, q, mapa) {
  const h = Math.abs(p.y - q.y) < 1e-6, L = mapa.limites || LIMITES;
  if (h) { const r = perto(mapa.ruasH, p.y, 'y'); return { h, nome: Math.abs(r.y - p.y) < L.ruaTol ? r.nome : p.y > L.portoes ? 'corredor dos portões' : null }; }
  const r = perto(mapa.ruasV, p.x, 'x'); return { h, nome: Math.abs(r.x - p.x) < 0.012 && p.y > L.vMin && p.y < L.vMax ? `Rua ${r.nome}` : null };
}
export function instrucoes(de, para, mapa, pontos) {
  FY = mapa.fatorY ?? 0.32;
  if (de.id === para.id || dist(de, para) < 0.004) return ['Você já está no destino.'];
  const pts = caminho(de, para, mapa);
  // trechos da rua (sem o primeiro e o último, que entram e saem dos estandes)
  // (no mapa plano o caminho já começa e termina na porta, então entram todos)
  let tr = [];
  const plano = mapa.estilo === 'plano';
  for (let i = plano ? 0 : 1; i < pts.length - (plano ? 1 : 2); i++) {
    const p = pts[i], q = pts[i + 1], n = nomeTrecho(p, q, mapa), len = dist(p, q);
    tr.push({ ...n, ini: p, fim: q, len });
  }
  // junta trechos curtos sem nome e trechos seguidos com o mesmo nome
  tr = tr.filter((t, i) => t.len >= 0.012 || i === 0 || i === tr.length - 1);
  const junto = [];
  for (const t of tr) {
    const u = junto[junto.length - 1];
    if (u && (u.nome && u.nome === t.nome || (!u.nome && !t.nome && (u.h === t.h || t.len < 0.03)) || (t.len < 0.02 && !t.nome))) { u.fim = t.fim; u.len += t.len; }
    else junto.push({ ...t });
  }
  const ign = [de.id, para.id], usadas = new Set();
  const art = (n) => n.startsWith('corredor') ? 'o' : 'a';
  // marco para trechos sem nome: palco/área grande perto, senão o estande mais perto da curva
  const marco = (p) => {
    const r0 = referencia(p, pontos, ign);
    if (r0 && !usadas.has(r0)) { usadas.add(r0); return `perto de ${r0}`; }
    const e = pontos.filter(q => q.tipo === 'estande' && !ign.includes(q.id) && !usadas.has(q.id))
      .reduce((m, q) => !m || dist(q, p) < dist(m, p) ? q : m, null);
    if (!e || dist(e, p) > 0.08) return null;
    usadas.add(e.id);
    const [, n, marca] = e.nome.match(/^Estande (\d+), ([^(]*)/) || [];
    return n ? `no estande ${n}${marca?.trim() ? ` (${marca.trim()})` : ''}` : `perto de ${e.nome}`;
  };
  const inicio = junto[0];
  let passos = [`Comece em ${de.nome} e siga ${!inicio ? 'em frente' : inicio.nome ? `pel${art(inicio.nome)} ${inicio.nome}` : 'em frente'}.`];
  for (let i = 1; i < junto.length; i++) {
    const a = junto[i - 1], b = junto[i], v = lado(dir(a.ini, a.fim), dir(b.ini, b.fim));
    // duas viradas sem nome muito perto uma da outra viram um passo só
    const c = junto[i + 1];
    if (!b.nome && c && b.len < 0.035) {
      const v2 = lado(dir(b.ini, b.fim), dir(c.ini, c.fim)), m = marco(b.ini);
      passos.push(`Vire à ${v}${m ? ` ${m}` : ''} e logo depois à ${v2}${c.nome ? ` n${art(c.nome)} ${c.nome}` : v2 === v ? ' de novo' : ''}.`);
      i++; continue;
    }
    if (b.nome) { const r0 = referencia(b.ini, pontos, ign), ref = r0 && !usadas.has(r0) ? r0 : null; if (ref) usadas.add(ref);
      passos.push(`Vire à ${v} n${art(b.nome)} ${b.nome}${ref ? ` (perto de ${ref})` : ''}.`); }
    else { const m = marco(b.ini); passos.push(`Vire à ${v} ${m || 'na próxima esquina'}.`); }
  }
  passos = passos.filter((s, i) => s !== passos[i - 1]);
  const ult = junto[junto.length - 1];
  if (ult) passos.push(`O destino fica à sua ${lado(dir(ult.ini, ult.fim), dir(ult.fim, para))}.`);
  if (MEZANINO.has(para.id)) passos.push('Ele fica no mezanino: suba pelo Portão 4.');
  passos.push(`Chegou: ${para.nome}${/[.!?]$/.test(para.nome) ? '' : '.'}`);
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
