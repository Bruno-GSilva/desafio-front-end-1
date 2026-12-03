// Dicas dos grupos de WhatsApp: estande existe, link só https de domínio da marca, texto curto.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const ler = p => JSON.parse(readFileSync(new URL('../public/data/' + p, import.meta.url), 'utf8'));
const d = ler('dicas.json'), mapa = ler('mapa.json');
test('dicas: estandes existem, links https e textos curtos', () => {
  for (const a of d.agendamentos) {
    assert.ok(mapa.pinos[String(a.estande)], a.marca);
    if (a.url) assert.match(a.url, /^https:\/\/[a-z0-9.-]+\.com\.br\//, a.url);
  }
  for (const x of d.dicas) {
    assert.ok(['agendamento', 'brinde', 'fila', 'macete'].includes(x.tipo), x.texto);
    if (x.estande !== null) assert.ok(mapa.pinos[String(x.estande)], x.texto);
    assert.ok(x.texto.length <= 220, x.texto);
  }
});

test('dicas do guia Jovvi: têm marca e a origem está descrita', () => {
  const j = d.dicas.filter(x => x.origem);
  assert.ok(j.length >= 10);
  for (const x of j) { assert.ok(d.origens[x.origem], x.texto); assert.ok(x.marca, x.texto); }
});
