import test from 'node:test';
import { SESSOES_MOVIDAS } from '../public/src/store.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { extrairPalcos } from '../scripts/extract_palcos.mjs';

const txt = readFileSync(new URL('../sources/palcos/prog_text.txt', import.meta.url), 'utf8');
const l = extrairPalcos(txt);
// Durante o evento o site esconde as sessões de hoje que já começaram: elas não são erro do extrator.
const agoraSP = new Date(Date.now() - 3 * 3600e3).toISOString(); // 'AAAA-MM-DDTHH:MM' em São Paulo
const jaPassou = s => `2026-12-${s.dia}T${s.ini}` < agoraSP.slice(0, 16);

const antigoP = JSON.parse(readFileSync('/tmp/palcos_antigo.json', 'utf8'));
const todasPassaram = (p, d) => antigoP.filter(s => s.palco === p && s.dia === d).every(jaPassou);
test('cada palco tem sessões em 03, 04 e 05', () => {
  for (const p of ['thunder', 'omelete']) for (const d of ['03', '04', '05'])
    if (!todasPassaram(p, d)) assert.ok(l.some(s => s.palco === p && s.dia === d), `${p} ${d}`);
});
test('horários coerentes e ids únicos', () => {
  for (const s of l) { assert.match(s.ini, /^\d\d:\d\d$/); assert.ok(s.ini < s.fim, s.id); }
  assert.equal(new Set(l.map(s => s.id)).size, l.length);
});
test('Todd McFarlane no Thunder sexta 18h (site trocou com o Lloyd em 04/12)', () => {
  // depois das 18h de sexta o site esconde a sessão: confere no palcos.json publicado
  const publicado = JSON.parse(readFileSync(new URL('../data/palcos.json', import.meta.url), 'utf8'));
  const t = l.find(s => /Apresenta: Todd McFarlane/.test(s.titulo)) || publicado.find(s => /Apresenta: Todd McFarlane/.test(s.titulo));
  assert.deepEqual([t.palco, t.dia, t.ini, t.fim], ['thunder', '04', '18:00', '19:00']);
});
test('todas as seções da programação, sem a Spoiler Night (02/12)', () => {
  assert.deepEqual([...new Set(l.map(s => s.palco))].sort(),
    ['blast', 'chiaroscuro', 'creators', 'fa', 'magic', 'omelete', 'omni', 'rpg', 'thunder', 'universe', 'valley']);
  assert.ok(l.every(s => ['03', '04', '05', '06'].includes(s.dia)));
  // o site esconde o que já passou; o palcos.json publicado guarda tudo
  const publicado = JSON.parse(readFileSync(new URL('../data/palcos.json', import.meta.url), 'utf8'));
  assert.ok(publicado.length > 400, String(publicado.length));
});
test('ids do Thunder e do Omelete continuam os mesmos (estrelas salvas não se perdem)', () => {
  const antigo = JSON.parse(readFileSync('/tmp/palcos_antigo.json', 'utf8'));
  const novos = new Set(l.map(s => s.id));
  const CANCELADAS = new Set(['blast-06-1800']); // Piano Blast das 18h saiu do site sem substituta (06/12)
  // "Em breve" pode sumir quando o site troca o horário ao anunciar a sessão de verdade
  const sumiram = antigo.filter(s => !novos.has(s.id) && !/^Em breve/.test(s.titulo) && !(s.id in SESSOES_MOVIDAS) && !CANCELADAS.has(s.id) && !jaPassou(s)).map(s => s.id);
  assert.deepEqual(sumiram, []);
});
test('Fotos & Autógrafos traz convidado, tipo e preço', () => {
  for (const s of l.filter(s => s.palco === 'fa')) {
    assert.match(s.preco, /^R\$ \d/, s.id); assert.ok(s.convidado, s.id);
    assert.doesNotMatch(s.descricao || '', /COMPRAR AGORA|Regras e condições/, s.id);
  }
  const s = l.find(s => s.palco === 'fa' && s.dia === '03' && /Elijah Wood \| Sessão de Autógrafo/.test(s.titulo));
  if (!s && jaPassou({ dia: '03', ini: '13:00' })) return;
  assert.equal(s.ini, '13:00');
  assert.equal(s.preco, 'R$ 440,00');
  assert.equal(s.convidado, 'Elijah Wood');
  assert.doesNotMatch(s.descricao, /COMPRAR AGORA|Regras e condições/);
});
test('Artists\' Valley traz a mesa', () => {
  for (const v of l.filter(s => s.palco === 'valley')) assert.match(String(v.mesa), /^\d+$/, v.id);
  const s = l.find(s => s.palco === 'valley' && s.dia === '03' && s.titulo === 'Rafael Albuquerque');
  if (!s && jaPassou({ dia: '03', ini: '14:00' })) return;
  assert.equal(s.mesa, '1');
  assert.equal(l.find(s => s.palco === 'valley' && /Chico Barney/.test(s.titulo)).mesa, '5');
});
test('RPG traz a mesa e o mestre', () => {
  for (const r of l.filter(s => s.palco === 'rpg' && /^Mesa \d+/.test(s.titulo))) assert.equal(String(r.mesa), r.titulo.match(/^Mesa (\d+)/)[1], r.id);
  const s = l.find(s => s.palco === 'rpg' && s.dia === '03' && s.ini === '13:00' && /D&D Marvel/.test(s.titulo));
  if (!s && jaPassou({ dia: '03', ini: '13:00' })) return;
  assert.equal(s.mesa, '2');
});
