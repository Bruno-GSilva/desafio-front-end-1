import test from 'node:test';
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
test('só Thunder e Omelete', () => {
  assert.deepEqual([...new Set(l.map(s => s.palco))].sort(), ['omelete', 'thunder']);
});
