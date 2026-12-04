import test from 'node:test';
import assert from 'node:assert/strict';
import { dicasPorMarca, semPrefixo } from '../public/src/dicas.js';

test('dicas agrupadas por estande, agendamento primeiro, gerais à parte', () => {
  const mapa = { nomes: { 60: { nome: 'Warner' }, 84: { nome: 'Shein' } } };
  const d = { agendamentos: [{ marca: 'Warner (Duna)', estande: 60, url: 'x' }],
    dicas: [{ tipo: 'brinde', estande: 84, texto: 'Shein: leque' }, { tipo: 'fila', estande: 60, texto: 'fila longa' },
      { tipo: 'brinde', texto: 'Asmodee: QR code' }, { tipo: 'macete', texto: 'Leve power bank pequena' }] };
  const r = dicasPorMarca(d, mapa);
  assert.deepEqual(r.grupos.map(g => g.marca), ['Warner', 'Asmodee', 'Shein']);
  assert.equal(r.grupos[0].itens.length, 1); assert.equal(r.grupos[0].fila, true);
  assert.equal(r.grupos[2].brinde, true);
  assert.equal(r.gerais.length, 1);
});

test('tira o nome da marca do começo do texto', () => {
  assert.equal(semPrefixo('Shein: leque para quem posta', 'Shein'), 'Leque para quem posta');
  assert.equal(semPrefixo('Thunder: pulseira', 'Shein'), 'Thunder: pulseira');
  assert.equal(semPrefixo('Thunder: pulseira', ''), 'Thunder: pulseira');
});
