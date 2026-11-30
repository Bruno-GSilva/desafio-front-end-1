import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { extrairAtivacoes } from '../scripts/extract_ativacoes.mjs';

test('extrai todas (90 em 30/11), todas com slug e campos', () => {
  const html = readFileSync(new URL('../sources/experiencias.html', import.meta.url), 'utf8');
  const l = extrairAtivacoes(html);
  assert.ok(l.length >= 90, String(l.length));
  assert.equal(new Set(l.map(a => a.slug)).size, l.length);
  for (const a of l) { assert.ok(a.slug); assert.ok(a.descricao); assert.ok(a.comoParticipar); assert.ok(Array.isArray(a.tipos)); }
  const kfc = l.find(a => a.marca === 'KFC');
  assert.equal(kfc.comoParticipar, 'Fila por ordem de chegada.');
});
