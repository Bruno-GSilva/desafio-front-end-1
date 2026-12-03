import { HORARIOS, minutos, hhmm, emSP } from './tempo.js';

const DURACAO = 20;      // estimativa média por ativação (min)
const EMPATE = 0.05;     // distância (fração do mapa) em que 'quero' passa na frente

const dist = (a, b) => (a && b && a.x !== undefined && b.x !== undefined) ? Math.hypot(a.x - b.x, (a.y - b.y) * 0.32) : Infinity;

// soQuero: a rota só com as ativações que a pessoa marcou como "Quero" (painéis com estrela continuam entrando).
export function planejarDia({ dia, agora = null, ativacoes, palcos, estado, mapa, origem = null, prioridade = null, soQuero = false }) {
  const [abre, fecha] = HORARIOS[dia].map(minutos);
  let inicio = abre;
  if (agora) { const sp = emSP(agora); if (sp.dia === dia) inicio = Math.max(abre, minutos(sp.hora)); }
  const st = estado.status || {}, estrelas = estado.estrelas || {};
  const pendentes = ativacoes.filter(a => a.dias.includes(dia) && st[a.slug] !== 'feito' && st[a.slug] !== 'pular' && (!soQuero || st[a.slug] === 'quero'));

  const fixos = [], lembretes = [];
  for (const p of palcos.filter(p => p.dia === dia && estrelas[p.id])) {
    const cfg = estrelas[p.id], fim = minutos(p.fim);
    if (fim <= inicio) continue;
    if (cfg.modo === 'garantir') fixos.push({ tipo: 'painel', ref: p, ini: Math.max(minutos(p.ini) - (cfg.filaMin ?? 60), inicio), fim, bloqueia: true });
    else lembretes.push({ tipo: 'lembrete', ref: p, ini: minutos(p.ini), fim, bloqueia: false });
  }
  for (const a of pendentes.filter(a => a.janela)) {
    const fim = minutos(a.janela.fim);
    if (fim <= inicio) continue;
    fixos.push({ tipo: 'ativacao', ref: a, ini: Math.max(minutos(a.janela.ini), inicio), fim, bloqueia: true, janela: true });
  }
  fixos.sort((a, b) => a.ini - b.ini);

  const livres = pendentes.filter(a => !a.janela);
  const entrada = mapa.pinos?.['2']?.[0];
  let pos = origem || entrada;
  const proxima = () => {
    const prio = prioridade ? livres.filter(a => prioridade.has(a.slug)) : [];
    const base = prio.length ? prio : livres;
    let best = Infinity;
    for (const a of base) best = Math.min(best, dist(pos, a));
    const cands = base.filter(a => dist(pos, a) <= best + EMPATE || (best === Infinity));
    const escolha = cands.find(a => st[a.slug] === 'quero') || cands.reduce((m, a) => dist(pos, a) < dist(pos, m) ? a : m, cands[0]);
    livres.splice(livres.indexOf(escolha), 1);
    if (escolha.x !== undefined) pos = escolha;
    return escolha;
  };

  const out = [];
  let t = inicio;
  for (const f of fixos) {
    while (livres.length && t + DURACAO <= f.ini) { out.push({ tipo: 'ativacao', ref: proxima(), ini: t, fim: t + DURACAO, bloqueia: false }); t += DURACAO; }
    out.push({ ...f, conflito: f.ini < t });
    t = Math.max(t, f.fim);
    if (f.tipo === 'ativacao' && f.ref.x !== undefined) pos = f.ref;
  }
  while (livres.length) { out.push({ tipo: 'ativacao', ref: proxima(), ini: t, fim: t + DURACAO, bloqueia: false, foraDoHorario: t + DURACAO > fecha }); t += DURACAO; }

  return [...out, ...lembretes].sort((a, b) => a.ini - b.ini || (a.bloqueia ? -1 : 1))
    .map(i => ({ ...i, ini: hhmm(i.ini), fim: hhmm(i.fim) }));
}
