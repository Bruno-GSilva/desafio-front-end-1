import test from 'node:test';
import assert from 'node:assert/strict';
import { filaEstimada, contaDoDia, PASSOS_FILA } from '../public/src/montar.js';
import { planejarDia } from '../public/src/roteiro.js';

const at = (slug, extra = {}) => ({ slug, dias: ['03'], janela: null, x: .5, y: .5, agendamento: 'nao', estande: 10, ...extra });

test('fila estimada: escolha da pessoa > relato do grupo > tipo de agendamento > padrão', () => {
  const dicas = { filas: { 57: 90 } };
  assert.equal(filaEstimada(at('a'), {}, null), 20);
  assert.equal(filaEstimada(at('a', { agendamento: 'misto' }), {}, null), 45);
  assert.equal(filaEstimada(at('a', { agendamento: 'app' }), {}, null), 30);
  assert.equal(filaEstimada(at('a', { estande: 57 }), {}, dicas), 90);
  assert.equal(filaEstimada(at('a', { estande: 57 }), { a: 15 }, dicas), 15);
  assert.deepEqual(PASSOS_FILA, [15, 30, 60, 120]);
});

test('conta do dia: soma fila + caminhada das escolhidas e compara com o tempo do dia', () => {
  const ativacoes = [at('a'), at('b'), at('c', { dias: ['04'] })];
  const estado = { status: { a: 'quero', b: 'quero', c: 'quero' }, estrelas: {}, filas: { a: 120 } };
  const c = contaDoDia({ dia: '03', ativacoes, palcos: [], estado, dicas: null, agora: null });
  assert.equal(c.escolhidas, 2);
  assert.equal(c.minutos, 120 + 5 + 20 + 5);
  assert.ok(c.disponivel > 300);
  assert.equal(c.cabe, true);
  const muito = { ...estado, filas: { a: 600 } };
  const c2 = contaDoDia({ dia: '03', ativacoes, palcos: [], estado: muito, dicas: null, agora: null });
  assert.equal(c2.cabe, false);
  assert.ok(c2.passa > 0);
});

test('roteiro usa a duração de cada parada', () => {
  const mapa = { pinos: { '2': [{ x: .8, y: .9 }] } };
  const ativacoes = [at('a', { x: .1 }), at('b', { x: .9 })];
  const it = planejarDia({ dia: '03', agora: null, ativacoes, palcos: [], estado: { status: {}, estrelas: {} }, mapa, duracao: a => (a.slug === 'b' ? 95 : 25) });
  const b = it.find(i => i.ref.slug === 'b'), a = it.find(i => i.ref.slug === 'a');
  const min = h => +h.slice(0, 2) * 60 + +h.slice(3);
  assert.equal(min(b.fim) - min(b.ini), 95);
  assert.equal(min(a.fim) - min(a.ini), 25);
});
