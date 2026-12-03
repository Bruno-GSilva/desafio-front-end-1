import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { listarPontos, maisProximo, buscarPontos } from '../public/src/pontos.js';

const mapa = JSON.parse(readFileSync(new URL('../public/data/mapa.json', import.meta.url), 'utf8'));
const ativacoes = JSON.parse(readFileSync(new URL('../public/data/ativacoes.json', import.meta.url), 'utf8'));
const pontos = listarPontos(mapa, ativacoes);

test('todos os 88 números e os palcos viram pontos', () => {
  for (let n = 1; n <= 88; n++) if (n !== 4 && n !== 5) assert.ok(pontos.some(p => p.id === 'pino-' + n), n);
  assert.ok(pontos.some(p => p.id === 'palco_thunder' && p.nome === 'Palco Thunder'));
  assert.ok(pontos.some(p => p.tipo === 'servico' && /^Banheiro/.test(p.nome)));
});
test('estande com ativação mostra a marca no nome', () => {
  const p = pontos.find(p => p.id === 'pino-35');
  assert.match(p.nome, /35/); assert.match(p.nome, /KFC/);
});
test('maisProximo encaixa no ponto existente', () => {
  const kfc = pontos.find(p => p.id === 'pino-35');
  assert.equal(maisProximo(pontos, { x: kfc.x + 0.002, y: kfc.y - 0.002 }).id, 'pino-35');
});
test('busca ignora acento e caixa', () => {
  assert.ok(buscarPontos(pontos, 'kfc').some(p => p.id === 'pino-35'));
  assert.ok(buscarPontos(pontos, 'agua').some(p => p.tipo === 'servico'));
  assert.ok(buscarPontos(pontos, 'thunder')[0].id === 'palco_thunder');
});
test('lista começa pelos estandes e não repete nomes', () => {
  const l = buscarPontos(pontos, '');
  assert.equal(l[0].tipo, 'estande');
  const nomes = l.map(p => p.nome);
  assert.equal(new Set(nomes).size, nomes.length, 'nomes repetidos: ' + nomes.filter((n, i) => nomes.indexOf(n) !== i).slice(0, 3));
});
test('estacionamento e metrô ficam fora (estão fora do pavilhão)', () => {
  assert.ok(!pontos.some(p => /Estacionamento|Transfer do metrô/.test(p.nome)));
});
test('número digitado: o estande exato vem primeiro, depois os que começam com ele', () => {
  const ids = q => buscarPontos(pontos, q).map(p => p.id);
  assert.equal(ids('35')[0], 'pino-35');
  assert.equal(ids('9')[0], 'pino-9');
  // "5" não é estande (é o metrô, fora do pavilhão): vêm 50 a 59, nunca 15, 25, 35 na frente
  const cinco = ids('5');
  assert.match(cinco[0], /^pino-5\d$/);
  assert.ok(!cinco.slice(0, 10).some(id => /^pino-[1-4]5$/.test(id)), cinco.slice(0, 10).join());
  // "1" é a entrada de convidados (um ou dois pontos, conforme o mapa): vêm antes de 10, 11…
  const um = buscarPontos(pontos, '1').slice(0, mapa.pinos['1'].length);
  assert.ok(um.every(p => /^pino-1(-\d+)?$/.test(p.id)), um.map(p => p.id).join());
  // "estande 12" também acha o 12 primeiro
  assert.equal(ids('estande 12')[0], 'pino-12');
});
test('portão, porta e saída acham as entradas do pavilhão', () => {
  for (const q of ['portão', 'portao', 'saida']) assert.ok(buscarPontos(pontos, q).some(p => p.tipo === 'acesso'), q);
});
test('nenhum lugar na lista termina em "(2)": repetidos ganham outra referência ou ficam só uma vez', () => {
  const l = buscarPontos(pontos, '');
  assert.ok(!l.some(p => /\(\d\)$/.test(p.nome)), l.filter(p => /\(\d\)$/.test(p.nome)).map(p => p.nome).slice(0, 4).join(' | '));
  // o mesmo estande com dois pinos aparece uma vez na lista, mas os dois continuam no catálogo (para tocar no mapa)
  assert.equal(l.filter(p => p.id.startsWith('pino-25')).length, 1);
  assert.equal(pontos.filter(p => p.id.startsWith('pino-25')).length, 2);
  // banheiros com nomes diferentes entre si
  const b = l.filter(p => p.nome.startsWith('Banheiro')).map(p => p.nome);
  assert.equal(new Set(b).size, b.length);
});
