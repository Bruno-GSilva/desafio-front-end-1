import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { extrairAtivacoes } from '../scripts/extract_ativacoes.mjs';

test('extrai 84 com campos', () => {
  const html = readFileSync(new URL('../sources/experiencias.html', import.meta.url), 'utf8');
  const l = extrairAtivacoes(html);
  assert.equal(l.length, 84);
  for (const a of l) { assert.ok(a.slug); assert.ok(a.descricao); assert.ok(a.comoParticipar); assert.ok(Array.isArray(a.tipos)); }
  const kfc = l.find(a => a.marca === 'KFC');
  assert.equal(kfc.comoParticipar, 'Fila por ordem de chegada.');
});
