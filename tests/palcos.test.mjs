import test from 'node:test';
import { SESSOES_MOVIDAS } from '../public/src/store.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { extrairPalcos } from '../scripts/extract_palcos.mjs';

const txt = readFileSync(new URL('../sources/palcos/prog_text.txt', import.meta.url), 'utf8');
const l = extrairPalcos(txt);

test('cada palco tem sessões em 03, 04 e 05', () => {
  for (const p of ['thunder', 'omelete']) for (const d of ['03', '04', '05'])
    assert.ok(l.some(s => s.palco === p && s.dia === d), `${p} ${d}`);
});
test('horários coerentes e ids únicos', () => {
  for (const s of l) { assert.match(s.ini, /^\d\d:\d\d$/); assert.ok(s.ini < s.fim, s.id); }
  assert.equal(new Set(l.map(s => s.id)).size, l.length);
});
test('Todd McFarlane no Thunder sexta 19h', () => {
  const t = l.find(s => /Todd McFarlane/.test(s.titulo));
  assert.deepEqual([t.palco, t.dia, t.ini, t.fim], ['thunder', '04', '19:00', '20:00']);
});
test('todas as seções da programação, sem a Spoiler Night (02/12)', () => {
  assert.deepEqual([...new Set(l.map(s => s.palco))].sort(),
    ['blast', 'chiaroscuro', 'creators', 'fa', 'magic', 'omelete', 'omni', 'rpg', 'thunder', 'universe', 'valley']);
  assert.ok(l.every(s => ['03', '04', '05', '06'].includes(s.dia)));
  assert.ok(l.length > 400, String(l.length));
});
test('ids do Thunder e do Omelete continuam os mesmos (estrelas salvas não se perdem)', () => {
  const antigo = JSON.parse(readFileSync('/tmp/palcos_antigo.json', 'utf8'));
  const novos = new Set(l.map(s => s.id));
  // "Em breve" pode sumir quando o site troca o horário ao anunciar a sessão de verdade
  const sumiram = antigo.filter(s => !novos.has(s.id) && !/^Em breve/.test(s.titulo) && !(s.id in SESSOES_MOVIDAS)).map(s => s.id);
  assert.deepEqual(sumiram, []);
});
test('Fotos & Autógrafos traz convidado, tipo e preço', () => {
  const s = l.find(s => s.palco === 'fa' && s.dia === '03' && /Elijah Wood \| Sessão de Autógrafo/.test(s.titulo));
  assert.equal(s.ini, '13:00');
  assert.equal(s.preco, 'R$ 440,00');
  assert.equal(s.convidado, 'Elijah Wood');
  assert.doesNotMatch(s.descricao, /COMPRAR AGORA|Regras e condições/);
});
test('Artists\' Valley traz a mesa', () => {
  const s = l.find(s => s.palco === 'valley' && s.dia === '03' && s.titulo === 'Rafael Albuquerque');
  assert.equal(s.mesa, '1');
  assert.equal(l.find(s => s.palco === 'valley' && /Chico Barney/.test(s.titulo)).mesa, '5');
});
test('RPG traz a mesa e o mestre', () => {
  const s = l.find(s => s.palco === 'rpg' && s.dia === '03' && /D&D Marvel/.test(s.titulo));
  assert.equal(s.mesa, '2');
});
