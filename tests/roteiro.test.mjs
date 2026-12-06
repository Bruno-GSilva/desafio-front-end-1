import test from 'node:test';
import assert from 'node:assert/strict';
import { planejarDia } from '../public/src/roteiro.js';
import { diaPadrao } from '../public/src/tempo.js';

const mapa = { pinos: { '2': [{ x: .8, y: .9 }] } };
const at = (slug, extra = {}) => ({ slug, dias: ['03', '04', '05', '06'], janela: null, x: .5, y: .5, ...extra });
const vazio = { status: {}, estrelas: {} };
const plano = (o) => planejarDia({ dia: '04', agora: null, ativacoes: [], palcos: [], estado: vazio, mapa, ...o });
const slugs = it => it.filter(i => i.tipo === 'ativacao').map(i => i.ref.slug);

test('filtra dia e domingo', () => {
  const r = plano({ ativacoes: [at('a'), at('dom', { dias: ['06'] }), at('sex', { dias: ['04'] })] });
  assert.deepEqual(slugs(r).sort(), ['a', 'sex']);
});
test('garantir bloqueia fila+painel', () => {
  const palcos = [{ id: 'thunder-04-1400', palco: 'thunder', dia: '04', ini: '14:00', fim: '15:00', titulo: 'X' }];
  const estado = { status: {}, estrelas: { 'thunder-04-1400': { modo: 'garantir', filaMin: 120 } } };
  const r = plano({ palcos, estado });
  const p = r.find(i => i.tipo === 'painel');
  assert.deepEqual([p.ini, p.fim, p.bloqueia], ['12:00', '15:00', true]);
});
test('se-der vira lembrete', () => {
  const palcos = [{ id: 'o1', palco: 'omelete', dia: '04', ini: '16:00', fim: '17:00', titulo: 'Y' }];
  const r = plano({ palcos, estado: { status: {}, estrelas: { o1: { modo: 'se-der', filaMin: 60 } } } });
  const l = r.find(i => i.ref.id === 'o1');
  assert.equal(l.tipo, 'lembrete'); assert.equal(l.bloqueia, false);
});
test('ignora passado', () => {
  const agora = new Date('2026-12-04T16:30:00-03:00');
  const r = plano({ agora, ativacoes: [at('fica', { janela: { ini: '16:00', fim: '17:00' } }), at('sai', { janela: { ini: '15:00', fim: '16:00' } })] });
  assert.deepEqual(slugs(r), ['fica']);
});
test('livres não começam antes de agora', () => {
  const agora = new Date('2026-12-04T16:30:00-03:00');
  const r = plano({ agora, ativacoes: [at('a')] });
  assert.ok(r[0].ini >= '16:30');
});
test('feito e pular somem', () => {
  const r = plano({ ativacoes: [at('a'), at('b'), at('c')], estado: { status: { a: 'feito', b: 'pular' }, estrelas: {} } });
  assert.deepEqual(slugs(r), ['c']);
});
test('livres não invadem bloco garantido', () => {
  const palcos = [{ id: 't', palco: 'thunder', dia: '04', ini: '14:00', fim: '15:00', titulo: 'X' }];
  const estado = { status: {}, estrelas: { t: { modo: 'garantir', filaMin: 120 } } };
  const ativacoes = Array.from({ length: 6 }, (_, k) => at('a' + k));
  const r = plano({ palcos, estado, ativacoes });
  for (const i of r.filter(i => i.tipo === 'ativacao')) assert.ok(i.fim <= '12:00' || i.ini >= '15:00', i.ini);
});
test('sem local vai pro fim', () => {
  const r = plano({ ativacoes: [at('semlocal', { x: undefined, y: undefined }), at('perto', { x: .79, y: .88 })] });
  assert.deepEqual(slugs(r), ['perto', 'semlocal']);
});
test('diaPadrao', () => {
  assert.equal(diaPadrao(new Date('2026-11-29T10:00:00-03:00')), '03');
  assert.equal(diaPadrao(new Date('2026-12-04T10:00:00-03:00')), '04');
  assert.equal(diaPadrao(new Date('2026-12-06T10:00:00-03:00')), '06');
  assert.equal(diaPadrao(new Date('2026-12-20T10:00:00-03:00')), '06');
});
test('parte da origem quando informada', () => {
  const ativacoes = [at('perto-entrada', { x: .79, y: .88 }), at('perto-origem', { x: .1, y: .2 })];
  const r1 = plano({ ativacoes });
  assert.equal(slugs(r1)[0], 'perto-entrada');
  const r2 = plano({ ativacoes, origem: { x: .11, y: .21 } });
  assert.equal(slugs(r2)[0], 'perto-origem');
});
test('prioridade coloca as escolhidas primeiro', () => {
  const r = plano({ ativacoes: [at('perto', { x: .79, y: .88 }), at('longe', { x: .1, y: .1 })], prioridade: new Set(['longe']) });
  assert.deepEqual(slugs(r), ['longe', 'perto']);
});

test('rota só com as que a pessoa marcou como Quero (e as com horário fixo marcadas como Quero)', () => {
  const ativacoes = [at('a', { x: .1 }), at('b', { x: .2 }), at('c', { x: .3, janela: { ini: '14:00', fim: '15:00' } }), at('d', { x: .4, janela: { ini: '16:00', fim: '17:00' } })];
  const estado = { status: { b: 'quero', d: 'quero' }, estrelas: {} };
  assert.deepEqual(slugs(plano({ ativacoes, estado, soQuero: true })).sort(), ['b', 'd']);
  assert.deepEqual(slugs(plano({ ativacoes, estado })).sort(), ['a', 'b', 'c', 'd']);
});

test('prioridade: Alta vem primeiro mesmo mais longe; Baixa fica por último e é a que não cabe', () => {
  const ativacoes = [at('perto', { x: .79, y: .88 }), at('longe', { x: .1, y: .1 }), at('baixa', { x: .78, y: .88 })];
  const estado = { status: { perto: 'quero', longe: 'quero', baixa: 'quero' }, estrelas: {}, prioridades: { longe: 'alta', baixa: 'baixa' } };
  const r = planejarDia({ dia: '04', agora: null, ativacoes, palcos: [], estado, mapa, soQuero: true, duracao: () => 200 });
  assert.deepEqual(r.map(i => i.ref.slug), ['longe', 'perto', 'baixa']);
  assert.equal(r.at(-1).foraDoHorario, true);
});

test('evento acaba domingo 6/12 às 20h de São Paulo (aviso final)', async () => {
  const { eventoAcabou } = await import('../public/src/tempo.js');
  assert.equal(eventoAcabou(new Date('2026-12-06T19:59:00-03:00')), false);
  assert.equal(eventoAcabou(new Date('2026-12-06T20:00:00-03:00')), true);
  assert.equal(eventoAcabou(new Date('2026-12-05T23:00:00-03:00')), false);
});
