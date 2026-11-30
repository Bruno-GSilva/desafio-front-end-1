// Mapa simplificado (data/plano): a rota anda só pelas ruas, da porta de um estande à porta do outro.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { listarPontos, buscarPontos } from '../public/src/pontos.js';
import { caminho, instrucoes } from '../public/src/guia.js';

const ler = p => JSON.parse(readFileSync(new URL('../' + p, import.meta.url), 'utf8'));
const mapa = ler('data/plano/mapa.json'), pontos = listarPontos(mapa, ler('public/data/ativacoes.json'));
const lista = buscarPontos(pontos, '').filter(p => p.tipo !== 'servico');
const { w, h, b64 } = mapa.andar, bin = Buffer.from(b64, 'base64');
const rua = (x, y) => (bin[(y * w + x) >> 3] >> (7 - ((y * w + x) & 7))) & 1;
const celulasFora = pts => {
  let fora = 0;
  for (let k = 1; k < pts.length; k++) {
    const a = pts[k - 1], b = pts[k], L = Math.max(1, Math.hypot((b.x - a.x) * w, (b.y - a.y) * h));
    for (let t = 0; t <= L; t++) if (!rua(Math.floor((a.x + (b.x - a.x) * t / L) * w), Math.floor((a.y + (b.y - a.y) * t / L) * h))) fora++;
  }
  return fora;
};

test('mapa plano: só anda pela rua (sem atalho por dentro dos estandes)', () => {
  assert.equal(mapa.estilo, 'plano');
  assert.equal(mapa.andar.dentro, undefined);
});
test('mapa plano: nenhuma rota atravessa estande, nem na saída nem na chegada', () => {
  let n = 0;
  for (let i = 0; i < lista.length; i += 3) for (let j = 1; j < lista.length; j += 5) {
    if (i === j) continue;
    const pts = caminho(lista[i], lista[j], mapa); n++;
    assert.ok(pts.length >= 1, `${lista[i].nome} → ${lista[j].nome}: sem caminho`);
    assert.equal(celulasFora(pts), 0, `${lista[i].nome} → ${lista[j].nome}`);
  }
  assert.ok(n > 300);
});
test('mapa plano: a linha sai por uma porta do próprio estande (nunca pelo vizinho)', () => {
  const idx = new Map(mapa.portas.map(e => [e.x + ',' + e.y, e.portas]));
  let conferidos = 0;
  for (const p of lista) {
    const l = idx.get(p.x + ',' + p.y); if (!l) continue;
    const ini = caminho(p, lista[0].id === p.id ? lista[1] : lista[0], mapa)[0];
    const d = Math.min(...l.map(([x, y]) => Math.hypot((x - ini.x) * w, (y - ini.y) * h)));
    assert.ok(d < 2.5, `${p.nome}: saiu a ${d.toFixed(1)} células da porta mais perto`); conferidos++;
  }
  assert.ok(conferidos > 80, String(conferidos));
});
test('mapa plano: passo a passo com nomes de rua e chegada', () => {
  const P = id => pontos.find(p => p.id === id);
  const s = instrucoes(P('pino-54'), P('pino-29'), mapa, pontos);
  assert.match(s[0], /^Comece em Estande 54/);
  assert.match(s.at(-1), /^Chegou: Estande 29, Funko/);
  const t = instrucoes(P('palco_thunder'), P('pino-88'), mapa, pontos).join(' ');
  assert.match(t, /Rua 2|Epic Street|Rua [A-O]/);
});
