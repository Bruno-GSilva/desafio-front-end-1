import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { montar, validar } from '../scripts/build_data.mjs';

const ler = p => JSON.parse(readFileSync(new URL('../' + p, import.meta.url), 'utf8'));
const raw = ler('data/raw-ativacoes.json');
const enr = ler('data/enriquecimento.json');
const marcas = ler('data/marcas-estande.json');
const mapa = { pinos: Object.fromEntries(Array.from({ length: 88 }, (_, i) => [String(i + 1), [{ x: .5, y: .5 }]])), icones: { guilda: { x: .4, y: .4 }, palco_omelete: { x: .9, y: .5 }, ccxp_store: { x: .6, y: .6 } } };

test('validacao: dados reais sem erros', () => {
  assert.deepEqual(validar(montar(raw, enr, marcas, mapa), raw), []);
});
test('validacao: fonte inventada vira erro', () => {
  const l = montar(raw, enr, marcas, mapa);
  const kfc = l.find(a => a.marca === 'KFC');
  kfc.brinde = 'Balde grátis'; kfc.brinde_fonte = 'ganhe um balde grátis';
  assert.ok(validar(l, raw).some(e => e.includes(kfc.slug)));
});
test('validacao: slug sem enriquecimento vira erro', () => {
  const e2 = { ...enr }; delete e2[raw[1].slug];
  assert.throws(() => montar(raw, e2, marcas, mapa), /sem enriquecimento/);
});
test('validacao: dia fora de 03-06 vira erro', () => {
  const l = montar(raw, enr, marcas, mapa); l[0].dias = ['07'];
  assert.ok(validar(l, raw).length > 0);
});
test('sem invenção: estande null não tem x/z', () => {
  const l = montar(raw, enr, marcas, mapa);
  const sem = l.filter(a => a.estande === null);
  assert.ok(sem.length >= 3);
  for (const a of sem) { assert.equal(a.x, undefined); assert.equal(a.y, undefined); }
  const com = l.find(a => a.marca === 'KFC'); assert.equal(typeof com.x, 'number');
});

import { extrasDosGrupos } from '../scripts/build_data.mjs';
test('brinde de grupo em estande sem ativação vira ativação extra', () => {
  const mapa = { pinos: { 84: [{ x: 1, y: 2 }], 10: [{ x: 0, y: 0 }] }, nomes: { 84: { nome: 'Shein' } } };
  const dicas = { dicas: [
    { tipo: 'brinde', estande: 84, texto: 'leque', curto: 'Leque' },
    { tipo: 'brinde', estande: 84, texto: 'leque 2', curto: 'Leque' },
    { tipo: 'brinde', estande: 10, texto: 'já tem ativação' },
    { tipo: 'fila', estande: 84, texto: 'x' }] };
  const l = extrasDosGrupos(dicas, mapa, [{ estande: 10 }]);
  assert.equal(l.length, 1);
  assert.equal(l[0].marca, 'Shein'); assert.equal(l[0].brinde, 'Leque'); assert.equal(l[0].extra, true); assert.equal(l[0].x, 1);
});
