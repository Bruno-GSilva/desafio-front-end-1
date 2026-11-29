import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PALCOS, infoPalco, buscarSessoes, filaPadrao } from '../public/src/sessoes.js';

const palcos = JSON.parse(readFileSync(new URL('../public/data/palcos.json', import.meta.url), 'utf8'));

test('toda seção da programação tem nome e ponto no mapa', () => {
  const mapa = JSON.parse(readFileSync(new URL('../public/data/mapa.json', import.meta.url), 'utf8'));
  for (const p of new Set(palcos.map(s => s.palco))) {
    const i = infoPalco(p);
    assert.ok(i.nome && i.curto && i.ponto, p);
  }
  assert.equal(infoPalco('universe').ponto, 'pino-13');
  assert.equal(infoPalco('fa').ponto, 'fotos_autografos');
  assert.equal(Object.keys(PALCOS)[0], 'thunder');
});

test('busca acha convidado sem acento nem maiúscula, em ordem de dia e hora', () => {
  const r = buscarSessoes(palcos, 'jensen');
  assert.deepEqual(r.map(s => s.id), ['thunder-05-1845']);
  const e = buscarSessoes(palcos, 'elijah wood');
  assert.ok(e.some(s => s.palco === 'fa') && e.some(s => s.palco === 'thunder'));
  for (let i = 1; i < e.length; i++) assert.ok(e[i - 1].dia + e[i - 1].ini <= e[i].dia + e[i].ini);
  assert.ok(buscarSessoes(palcos, 'hortencia').length >= 1);
  assert.equal(buscarSessoes(palcos, 'rafael albuquerque')[0].palco, 'valley');
  assert.deepEqual(buscarSessoes(palcos, ' a '), []);
});

test('fila padrão por tipo de seção', () => {
  assert.equal(filaPadrao('thunder'), 120);
  assert.equal(filaPadrao('omelete'), 60);
  assert.equal(filaPadrao('fa'), 15);
  assert.equal(filaPadrao('blast'), 30);
});
