import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Lê o texto da página /programacao (como aparece no navegador) e devolve as sessões de todas as seções.
// Palcos: a página não informa o fim; cada sessão termina quando começa a próxima do mesmo palco/dia,
// com teto de 90 min; a última do dia dura 60 min. Seções com sessões em paralelo (autógrafos, RPG) têm duração fixa.
const SECOES = [
  ['PALCO THUNDER', 'thunder'], ['PALCO OMELETE', 'omelete'], ['PALCO BLAST', 'blast'], ['PALCO UNIVERSE', 'universe'],
  ['PALCO MAGIC', 'magic'], ['PALCO OMNI', 'omni'], ['DIMENSÃO RPG', 'rpg'], ['PALCO CHIAROSCURO', 'chiaroscuro'],
  ['FOTOS & AUTÓGRAFOS - CREATORS', 'creators'], ['FOTOS & AUTÓGRAFOS', 'fa'], ["ARTISTS' VALLEY - AUTÓGRAFOS", 'valley'],
];
const PARALELO = { fa: 60, creators: 60, valley: 60, rpg: 120 };
const DIAS = ['03', '04', '05', '06'];
const RUIDO = /^(VER MAIS|COMPRAR AGORA|COMPRAR F&A|Confira todos os horários|Regras e condições|Veja as regras|Autógrafos por ordem de chegada|As vagas são por ordem de chegada|"?Mesa \d+\.?$)/i;

export function extrairPalcos(texto) {
  const linhas = texto.split('\n').map(s => s.trim()).filter(Boolean);
  const out = [];
  let palco = null;
  const sessao = i => /^\d\d\.12$/.test(linhas[i] || '') && /^\d\dH\d\d$/.test(linhas[i + 1] || '');
  for (let i = 0; i < linhas.length; i++) {
    const L = linhas[i];
    const sec = SECOES.find(([k]) => L.toUpperCase().startsWith(k));
    if (sec && sessao(i + 1)) { palco = sec[1]; continue; }
    if (/^(PALCOS E ÁREAS|SÃO PAULO EXPO)/.test(L)) palco = null;
    if (!palco || !sessao(i)) continue;
    const dia = L.slice(0, 2), h = linhas[i + 1];
    let titulo = linhas[i + 2] || '';
    const corpo = [];
    let j = i + 3;
    for (; j < linhas.length && linhas[j] !== 'VER MAIS' && !sessao(j); j++) corpo.push(linhas[j]);
    i = j - 1;
    if (!DIAS.includes(dia)) continue;
    const s = { palco, dia, ini: `${h.slice(0, 2)}:${h.slice(3)}`, titulo: /^Em Breve$/i.test(titulo) ? 'Em breve (a anunciar)' : titulo };
    const mesa = (palco === 'rpg' ? titulo : corpo.join(' ')).match(/Mesa (\d+)/i);
    if (mesa && (palco === 'valley' || palco === 'rpg')) s.mesa = mesa[1];
    const preco = corpo.join(' ').match(/R\$ ?[\d.]+,\d\d/);
    if (palco === 'fa') { s.convidado = titulo.split('|')[0].trim(); if (preco) s.preco = preco[0].replace('R$', 'R$ ').replace('  ', ' '); }
    const mestre = corpo.find(c => /^Mestre/i.test(c));
    if (mestre) s.mestre = mestre.replace(/^Mestre\s*-\s*/i, '').replace(/\.$/, '');
    s.descricao = palco === 'fa' ? '' : corpo.filter(c => !RUIDO.test(c) && c !== mestre).join(' ').replace(/^"|"$/g, '').trim();
    out.push(s);
  }
  const min = s => +s.slice(0, 2) * 60 + +s.slice(3);
  const hhmm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const ordem = out.map((s, k) => ({ s, k })).sort((a, b) => (a.s.palco + a.s.dia + a.s.ini).localeCompare(b.s.palco + b.s.dia + b.s.ini) || a.k - b.k).map(x => x.s);
  const usados = new Map();
  return ordem.map((s, k) => {
    let fim;
    if (PARALELO[s.palco]) fim = min(s.ini) + PARALELO[s.palco];
    else {
      const prox = ordem.slice(k + 1).find(o => o.palco === s.palco && o.dia === s.dia && o.ini > s.ini);
      fim = prox ? Math.min(min(prox.ini), min(s.ini) + 90) : min(s.ini) + 60;
    }
    const base = `${s.palco}-${s.dia}-${s.ini.replace(':', '')}`, n = (usados.get(base) || 0) + 1;
    usados.set(base, n);
    return { id: n === 1 ? base : `${base}-${n}`, ...s, fim: hhmm(Math.min(fim, 23 * 60 + 59)) };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const novo = extrairPalcos(readFileSync(process.argv[2] || 'sources/palcos/prog_text.txt', 'utf8'));
  // o site tira os dias que já passaram: mantém do arquivo atual os dias que não vieram no texto novo
  const dias = new Set(novo.map(s => s.dia));
  let antigo = []; try { antigo = JSON.parse(readFileSync('data/palcos.json', 'utf8')); } catch {}
  const l = [...antigo.filter(s => !dias.has(s.dia)), ...novo];
  writeFileSync('data/palcos.json', JSON.stringify(l, null, 1));
  writeFileSync('public/data/palcos.json', JSON.stringify(l));
  console.log(l.length, 'sessões');
}
