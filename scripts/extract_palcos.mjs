import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Lê o texto da página /programacao (como aparece no navegador) e devolve as sessões de Thunder e Omelete.
// A página não informa o fim: cada sessão termina quando começa a próxima do mesmo palco/dia, com teto de 90 min;
// a última do dia dura 60 min.
const SECOES = { 'PALCO THUNDER': 'thunder', 'PALCO OMELETE': 'omelete' };

export function extrairPalcos(texto) {
  const linhas = texto.split('\n').map(s => s.trim()).filter(Boolean);
  const out = [];
  let palco = null;
  for (let i = 0; i < linhas.length; i++) {
    const L = linhas[i];
    if (/^(PALCO |OMELETE TV|DIMENSÃO|PALCOS E ÁREAS|ARTISTS)/.test(L)) {
      palco = Object.entries(SECOES).find(([k]) => L.startsWith(k))?.[1] ?? null;
      continue;
    }
    if (!palco) continue;
    const d = L.match(/^(\d\d)\.12$/), h = (linhas[i + 1] || '').match(/^(\d\d)H(\d\d)$/);
    if (!d || !h) continue;
    const titulo = linhas[i + 2] || '';
    const desc = linhas[i + 3] && linhas[i + 3] !== 'VER MAIS' ? linhas[i + 3] : '';
    out.push({ palco, dia: d[1], ini: `${h[1]}:${h[2]}`, titulo: titulo === 'Em Breve' ? 'Em breve (a anunciar)' : titulo, descricao: desc });
    i += 2;
  }
  const min = s => +s.slice(0, 2) * 60 + +s.slice(3);
  const hhmm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  out.sort((a, b) => (a.palco + a.dia + a.ini).localeCompare(b.palco + b.dia + b.ini));
  return out.map((s, k) => {
    const prox = out[k + 1] && out[k + 1].palco === s.palco && out[k + 1].dia === s.dia ? min(out[k + 1].ini) : null;
    const fim = prox !== null ? Math.min(prox, min(s.ini) + 90) : min(s.ini) + 60;
    return { id: `${s.palco}-${s.dia}-${s.ini.replace(':', '')}`, ...s, fim: hhmm(fim) };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const l = extrairPalcos(readFileSync(process.argv[2] || 'sources/palcos/prog_text.txt', 'utf8'));
  writeFileSync('data/palcos.json', JSON.stringify(l, null, 1));
  writeFileSync('public/data/palcos.json', JSON.stringify(l));
  console.log(l.length, 'sessões');
}
