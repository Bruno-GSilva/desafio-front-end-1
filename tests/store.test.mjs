import test from 'node:test';
import assert from 'node:assert/strict';
import { criarStore } from '../public/src/store.js';

const memoria = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

test('persiste entre instâncias', () => {
  const s = memoria(); const a = criarStore(s);
  a.setStatus('kfc', 'feito'); a.setNota('kfc', 'fila 20 min');
  const b = criarStore(s);
  assert.equal(b.get().status.kfc, 'feito'); assert.equal(b.get().notas.kfc, 'fila 20 min'); assert.equal(b.persistente, true);
});
test('store sem storage', () => {
  const ruim = { getItem() { throw new Error('bloqueado'); }, setItem() { throw new Error('bloqueado'); } };
  const s = criarStore(ruim);
  assert.equal(s.persistente, false);
  s.setStatus('x', 'quero'); assert.equal(s.get().status.x, 'quero');
});
test('backup ida e volta', () => {
  const a = criarStore(memoria()); a.setStatus('x', 'feito'); a.setEstrela('t1', { modo: 'garantir', filaMin: 90 });
  const b = criarStore(memoria());
  assert.equal(b.importar(a.exportar()), true);
  assert.deepEqual(b.get(), a.get());
  assert.equal(b.importar('lixo%%'), false);
});
test('status null remove', () => {
  const a = criarStore(memoria()); a.setStatus('x', 'feito'); a.setStatus('x', null);
  assert.equal('x' in a.get().status, false);
});
test('posição salva e lida', () => {
  const a = criarStore(memoria()); a.setPosicao({ x: .3, y: .4, t: 123 });
  assert.deepEqual(a.get().posicao, { x: .3, y: .4, t: 123 });
});
test('preferências salvas', () => {
  const s = memoria(); const a = criarStore(s); a.setPref('marvel', true);
  assert.equal(criarStore(s).get().prefs.marvel, true);
});
test('resetar limpa só a parte pedida e salva', () => {
  const s = memoria(), a = criarStore(s);
  a.setStatus('x', 'feito'); a.setNota('x', 'fila longa'); a.setEstrela('p', { modo: 'garantir' }); a.setPref('marvel', true); a.setPosicao({ x: 1, y: 1 });
  a.resetar('progresso');
  assert.deepEqual([a.get().status, a.get().notas], [{}, {}]);
  assert.ok(a.get().estrelas.p && a.get().prefs.marvel && a.get().posicao);
  a.resetar('estrelas');
  assert.deepEqual(a.get().estrelas, {});
  a.resetar('tudo');
  assert.deepEqual(criarStore(s).get(), { status: {}, notas: {}, estrelas: {}, prefs: {}, filas: {}, prioridades: {} });
});

test('ativação que trocou de slug no site leva junto o "feito" e a nota', () => {
  const mem = new Map([['cacador-ccxp26-v1', JSON.stringify({ status: { 'patties-burger': 'feito', 'chiaroscuro-studios-blue-relic-by-chiaroscuro-studios': 'quero' }, notas: { 'patties-burger': 'fila boa' } })]]);
  const st = criarStore({ getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) });
  assert.equal(st.get().status['encontro-de-fas-kadu-nasmar-e-gab-vaccaro'], 'feito');
  assert.equal(st.get().status['blue-relic-by-chiaroscuro-studios'], 'quero');
  assert.equal(st.get().notas['encontro-de-fas-kadu-nasmar-e-gab-vaccaro'], 'fila boa');
  assert.equal(st.get().status['patties-burger'], undefined);
});
