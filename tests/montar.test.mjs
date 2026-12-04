import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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

import { naCompra, progressoBrindes, outrosBrindes } from '../public/src/montar.js';

test('brinde na compra x grátis: olha só o texto do brinde', () => {
  assert.equal(naCompra({ brinde: 'Pelúcia do Caramelo da Silva (compras a partir de R$ 800 com cartão BB Visa)' }), true);
  assert.equal(naCompra({ brinde: '10% de desconto na CCXP Store (cartão BB/Visa)' }), true);
  assert.equal(naCompra({ brinde: 'Pin e pôster' }), false);
  assert.equal(naCompra({ brinde: null }), false);
});

test('progresso: brindes pegos de todos e das escolhidas, só nos dias do evento', () => {
  const l = [at('a', { brinde: 'x' }), at('b', { brinde: 'y' }), at('c', { brinde: null }), at('d', { brinde: 'z', dias: [] })];
  const p = progressoBrindes(l, { a: 'feito', b: 'quero', c: 'feito' });
  assert.deepEqual(p, { pegos: 1, total: 2, quero: 1 });
});

test('outros brindes: guia e grupos (com marca) em estandes sem ativação', () => {
  const dicas = { dicas: [
    { tipo: 'brinde', estande: 87, origem: 'jovvi', marca: 'Topps', texto: 'cards' },
    { tipo: 'brinde', estande: 10, origem: 'jovvi', marca: 'X', texto: 'já tem' },
    { tipo: 'brinde', estande: 5, texto: 'do grupo' }] };
  const o = outrosBrindes([at('a', { brinde: 'x' })], dicas);
  assert.deepEqual(o.map(x => x.marca), ['Topps']);
});

import { brindeNoEstande } from '../public/src/montar.js';
test('brinde no estande: só quando o site não diz, e só do mesmo estande', () => {
  const dicas = { dicas: [{ tipo: 'brinde', estande: 39, texto: 'garra' }, { tipo: 'fila', estande: 39, texto: 'x' }] };
  assert.equal(brindeNoEstande(at('a', { estande: 39, brinde: null }), dicas), 'garra');
  assert.equal(brindeNoEstande(at('a', { estande: 39, brinde: 'pin' }), dicas), null);
  assert.equal(brindeNoEstande(at('a', { estande: 40, brinde: null }), dicas), null);
});

test('brinde no estande: relato que cita uma ativação vale só para ela', () => {
  const l = [at('re', { estande: 22, titulo: 'Escape Room - Resident Evil', brinde: null }), at('sf', { estande: 22, titulo: 'Street Fighter – desafie seu amigo!', brinde: null })];
  const dicas = { dicas: [{ tipo: 'brinde', estande: 22, texto: 'Escape room de Resident Evil: ecobag.' }] };
  assert.match(brindeNoEstande(l[0], dicas, l), /ecobag/);
  assert.equal(brindeNoEstande(l[1], dicas, l), null);
});

import { sugerirPrioridade } from '../public/src/montar.js';
test('prioridade sugerida: estúdio, fila longa ou agendamento = alta; rápida e sem agendamento = baixa', () => {
  assert.equal(sugerirPrioridade(at('w', { marca: 'Warner Bros.' }), {}, null), 'alta');
  assert.equal(sugerirPrioridade(at('h', { marca: 'X', estande: 57 }), {}, { filas: { 57: 90 } }), 'alta');
  assert.equal(sugerirPrioridade(at('a', { marca: 'X', agendamento: 'app' }), {}, null), 'alta');
  assert.equal(sugerirPrioridade(at('b', { marca: 'X', brinde: 'Recompensa (80 primeiros)' }), {}, null), 'alta');
  assert.equal(sugerirPrioridade(at('q', { marca: 'Mentos' }), {}, null), 'baixa');
  assert.equal(sugerirPrioridade(at('m', { marca: 'X', agendamento: 'misto' }), {}, null), 'media');
});

import { ordemLista, mover, ordenarPor } from '../public/src/montar.js';
test('minha lista: segue a ordem salva e põe as novas no fim pela prioridade sugerida', () => {
  const l = [at('a', { marca: 'X' }), at('b', { marca: 'Warner' }), at('c', { marca: 'Y' })];
  const est = { status: { a: 'quero', b: 'quero', c: 'quero' }, prefs: { ordem: ['c'] }, filas: {} };
  assert.deepEqual(ordemLista(l, est, null).map(a => a.slug), ['c', 'b', 'a']);
});
test('mover sobe e desce uma posição sem sair da lista', () => {
  assert.deepEqual(mover(['a', 'b', 'c'], 'c', -1), ['a', 'c', 'b']);
  assert.deepEqual(mover(['a', 'b', 'c'], 'a', -1), ['a', 'b', 'c']);
  assert.deepEqual(mover(['a', 'b', 'c'], 'a', 1), ['b', 'a', 'c']);
});
test('ordenar por distância encadeia o mais perto a partir de onde a pessoa está', () => {
  const l = [at('longe', { x: .9, y: .5 }), at('perto', { x: .2, y: .5 }), at('meio', { x: .5, y: .5 })];
  assert.deepEqual(ordenarPor('distancia', l, { origem: { x: 0, y: .5 } }).map(a => a.slug), ['perto', 'meio', 'longe']);
  const f = { filas: { } };
  assert.deepEqual(ordenarPor('fila', [at('x', { agendamento: 'app' }), at('y', {})], f).map(a => a.slug), ['y', 'x']);
});
test('rota "Minhas" segue a ordem da lista', () => {
  const ativacoes = [at('perto', { x: .79, y: .88 }), at('longe', { x: .1, y: .1 })];
  const estado = { status: { perto: 'quero', longe: 'quero' }, estrelas: {}, prefs: { ordem: ['longe', 'perto'] } };
  const mapa = JSON.parse(readFileSync(new URL('../public/data/mapa.json', import.meta.url)));
  const r = planejarDia({ dia: '03', agora: null, ativacoes, palcos: [], estado, mapa, soQuero: true, posicao: a => estado.prefs.ordem.indexOf(a.slug) });
  assert.deepEqual(r.map(i => i.ref.slug), ['longe', 'perto']);
});

import { fotosDaAtivacao } from '../public/src/montar.js';
test('fotos de brinde: a que cita o título vai só para essa ativação; sem citação vale para o estande', () => {
  const at = [{ slug: 'p', estande: 53, titulo: 'Parade Vought A Origem' }, { slug: 'r', estande: 53, titulo: 'Um Herói por um Dia- Vought Rising' }];
  const dicas = { fotos: [{ estande: 53, ativacao: 'Vought Rising', url: 'u1' }, { estande: 53, ativacao: '', url: 'u2' }, { estande: 53, ativacao: 'Coisa sem par', url: 'u3' }] };
  assert.deepEqual(fotosDaAtivacao(at[1], dicas, at).map(f => f.url), ['u1', 'u2', 'u3']);
  assert.deepEqual(fotosDaAtivacao(at[0], dicas, at).map(f => f.url), ['u2', 'u3']);
});
