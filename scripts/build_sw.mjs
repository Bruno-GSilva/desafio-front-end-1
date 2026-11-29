import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';

const PUB = 'public';
const lista = [];
const andar = d => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) andar(p); else lista.push(p); } };
andar(PUB);
const arquivos = lista.map(p => relative(PUB, p).split('\\').join('/')).filter(f => f !== 'sw.js').sort();
const h = createHash('sha256'); for (const f of arquivos) h.update(f).update(readFileSync(join(PUB, f)));
const versao = h.digest('hex').slice(0, 10);
const precache = ['./', ...arquivos.map(f => './' + f)];
writeFileSync(join(PUB, 'sw.js'), readFileSync('scripts/sw.template.js', 'utf8').replace('__VERSAO__', versao).replace('__PRECACHE__', JSON.stringify(precache)));
console.log('sw.js', versao, precache.length, 'arquivos');
