import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { listarPontos } from '../public/src/pontos.js';
import { instrucoes, pertoDe, acontecendoAgora, ics } from '../public/src/guia.js';

const ler = p => JSON.parse(readFileSync(new URL('../public/data/' + p, import.meta.url), 'utf8'));
const mapa = ler('mapa.json'), ativacoes = ler('ativacoes.json'), palcos = ler('palcos.json');
const pontos = listarPontos(mapa, ativacoes);
const P = id => pontos.find(p => p.id === id);

test('instruções citam corredores e terminam no destino', () => {
  const passos = instrucoes(P('pino-35'), P('palco_thunder'), mapa, pontos);
  assert.ok(passos.length >= 2);
  assert.match(passos.join(' '), /Rua|Epic Street/);
  assert.match(passos.at(-1), /Palco Thunder/);
});
test('instruções para o mesmo ponto', () => {
  assert.match(instrucoes(P('pino-35'), P('pino-35'), mapa, pontos)[0], /já está/i);
});
test('perto de mim acha o serviço mais próximo', () => {
  const b = pertoDe(P('pino-35'), 'banheiro', pontos);
  assert.match(b.nome, /^Banheiro/);
  const outros = pontos.filter(p => p.id.startsWith('banheiro'));
  const d = q => Math.hypot(q.x - P('pino-35').x, (q.y - P('pino-35').y) * .32);
  assert.ok(outros.every(o => d(o) >= d(b)));
});
test('acontecendo agora: janela da Guilda em andamento e painel com estrela em breve', () => {
  const agora = new Date('2026-12-05T16:30:00-03:00');
  const estado = { status: {}, estrelas: { [palcos.find(p => p.dia === '05' && p.ini >= '16:40' && p.ini <= '17:00')?.id || 'x']: { modo: 'garantir', filaMin: 60 } } };
  const l = acontecendoAgora({ agora, ativacoes, palcos, estado });
  assert.ok(l.some(i => i.tipo === 'ativacao' && /Guilda Quadrinhos/.test(i.ref.titulo) && i.estado === 'agora'));
  for (const i of l) assert.ok(i.minutos <= 30);
});
test('acontecendo agora ignora outro dia e o que já foi feito', () => {
  const agora = new Date('2026-12-05T16:30:00-03:00');
  const g = ativacoes.find(a => /05\/12 \| 16:00/.test(a.titulo));
  const l = acontecendoAgora({ agora, ativacoes, palcos, estado: { status: { [g.slug]: 'feito' }, estrelas: {} } });
  assert.ok(!l.some(i => i.ref.slug === g.slug));
  assert.equal(acontecendoAgora({ agora: new Date('2026-11-29T16:30:00-03:00'), ativacoes, palcos, estado: { status: {}, estrelas: {} } }).length, 0);
});
test('ics tem alarme 10 min antes no fuso de SP', () => {
  const t = ics({ titulo: 'Teste', dia: '05', ini: '16:00', fim: '17:00', local: 'Estande 1' });
  assert.match(t, /BEGIN:VCALENDAR/); assert.match(t, /DTSTART;TZID=America\/Sao_Paulo:20261205T160000/);
  assert.match(t, /TRIGGER:-PT10M/);
});
test('passo a passo diz esquerda/direita', () => {
  const t = instrucoes(P('pino-2'), P('palco_thunder'), mapa, pontos).join(' ');
  assert.match(t, /esquerda|direita/);
});
test('mezanino avisa para subir pelo Portão 4', () => {
  const t = instrucoes(P('pino-2'), P('pino-49'), mapa, pontos).join(' ');
  assert.match(t, /Portão 4/);
});
import { marvel, destaquesDoDia } from '../public/src/guia.js';
test('Marvel Day: painéis e ativações da Marvel na quinta', () => {
  const m = marvel(ativacoes, palcos);
  assert.ok(m.paineis.length >= 3 && m.paineis.every(p => p.dia === '03'));
  assert.ok(m.ativacoes.some(a => a.marca === 'KFC') && m.ativacoes.some(a => a.marca === 'JEEP'));
  assert.deepEqual(m.lugares.map(l => l.id).sort(), ['pino-14', 'pino-78']);
});
test('destaque do Jensen no sábado no Palco Thunder', () => {
  const d = destaquesDoDia('05', palcos);
  assert.equal(d.length, 1); assert.equal(d[0].ponto, 'palco_thunder'); assert.equal(d[0].ini, '18:45');
  assert.equal(destaquesDoDia('03', palcos).length, 0);
});

test('espelhos liga sessão do Omelete ao painel do Thunder com o mesmo tema no mesmo dia', async () => {
  const { espelhos } = await import('../public/src/guia.js');
  const palcos = JSON.parse(readFileSync(new URL('../public/data/palcos.json', import.meta.url)));
  const m = espelhos(palcos);
  const id = (pal, dia, ini) => palcos.find((p) => p.palco === pal && p.dia === dia && p.ini === ini).id;
  assert.equal(m.get(id('omelete', '05', '20:45'))?.ini, '20:00'); // A Corte do Rei
  assert.equal(m.get(id('omelete', '05', '19:20'))?.ini, '18:45'); // Vought Rising
  assert.equal(m.get(id('omelete', '06', '12:30')), undefined); // Lloyd no Omelete é domingo; no Thunder, sexta
  assert.equal(m.get(id('omelete', '04', '19:00'))?.ini, '20:00'); // Fellowship Forever
  assert.equal(m.get(id('omelete', '05', '15:35')), undefined); // Choque de Cultura é só do Omelete
  assert.equal(m.get(id('omelete', '03', '14:30')), undefined);
  assert.equal(m.get(id('omelete', '05', '18:25'))?.id, 'blast-05-1700'); // Hadestown, o texto fala do Blast
  assert.equal(m.get(id('omelete', '06', '17:30'))?.palco, 'blast'); // O Diabo Veste Prada
  for (const [k] of m) assert.ok(k.startsWith('omelete'));
});
// Passo a passo intuitivo: toda virada tem rua com nome ou um lugar de referência, e nada se repete.
const VAGO = /(no|pelo) corredor(?! dos)\b(?! \(perto)/;
const amostra = [['palco_omelete', 'pino-1'], ['pino-34', 'palco_thunder'], ['ccxp_store', 'palco_blast'], ['pino-12', 'banheiro-0'], ['palco_thunder', 'pino-88'], ['pino-15', 'pino-70'], ['pino-60', 'pino-20'], ['fotos_autografos', 'pino-40']];
test('passo a passo: nenhuma virada é só "no corredor" e nenhum passo se repete', () => {
  for (const [a, b] of amostra) {
    const passos = instrucoes(P(a), P(b), mapa, pontos);
    for (const s of passos) assert.doesNotMatch(s, VAGO, `${a}→${b}: "${s}"`);
    for (let i = 1; i < passos.length; i++) assert.notEqual(passos[i], passos[i - 1], `${a}→${b} repetido: ${passos[i]}`);
    assert.match(passos.at(-1), /^Chegou:/);
  }
});
test('passo a passo: virada sem nome de rua cita um estande ou palco perto', () => {
  const t = instrucoes(P('palco_thunder'), P('pino-88'), mapa, pontos).slice(1, -2);
  for (const s of t) if (/^Vire/.test(s) && !/Rua|Avenida|Epic Street|corredor dos portões/.test(s)) assert.match(s, /estande \d+|perto d[eoa]/, s);
});
