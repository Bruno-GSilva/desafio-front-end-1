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

// Mesmo caminho do mapa: corredor horizontal mais próximo, rua com letra para trocar de corredor.
export function instrucoes(de, para, mapa, pontos) {
  if (de.id === para.id || dist(de, para) < 0.004) return ['Você já está no destino.'];
  const ha = perto(mapa.ruasH, de.y, 'y'), hb = perto(mapa.ruasH, para.y, 'y');
  const ign = [de.id, para.id];
  const passos = [`Comece em ${de.nome}, na ${ha.nome}.`];
  if (ha.nome === hb.nome) {
    const v = perto(mapa.ruasV, para.x, 'x'), ref = referencia({ x: para.x, y: ha.y }, pontos, ign);
    passos.push(`Siga pela ${ha.nome} até a altura da Rua ${v.nome}${ref ? `, perto de ${ref}` : ''}.`);
  } else {
    const v = perto(mapa.ruasV, (de.x + para.x) / 2, 'x');
    const ref1 = referencia({ x: v.x, y: ha.y }, pontos, ign);
    passos.push(`Siga pela ${ha.nome} até a Rua ${v.nome}${ref1 ? ` (perto de ${ref1})` : ''}.`);
    passos.push(`Entre na Rua ${v.nome} e vá até a ${hb.nome}.`);
    const v2 = perto(mapa.ruasV, para.x, 'x');
    if (v2.nome !== v.nome) passos.push(`Na ${hb.nome}, siga até a altura da Rua ${v2.nome}.`);
  }
  passos.push(`Chegou: ${para.nome}.`);
  return passos;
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
