import { HORARIOS, minutos, hhmm, emSP } from './tempo.js';

const DURACAO = 20;      // estimativa média por ativação (min)
const EMPATE = 0.05;
const NIVEL = { alta: 0, media: 1, baixa: 2 };
export const PRIORIDADES = ['alta', 'media', 'baixa'];     // distância (fração do mapa) em que 'quero' passa na frente

const dist = (a, b) => (a && b && a.x !== undefined && b.x !== undefined) ? Math.hypot(a.x - b.x, (a.y - b.y) * 0.32) : Infinity;

// soQuero: a rota só com as ativações que a pessoa marcou como "Quero" (painéis com estrela continuam entrando).
export function planejarDia({ dia, agora = null, ativacoes, palcos, estado, mapa, origem = null, prioridade = null, soQuero = false, duracao = null, sugestao = null, posicao = null }) {
  const dur = a => (duracao ? duracao(a) : DURACAO);
  const [abre, fecha] = HORARIOS[dia].map(minutos);
  let inicio = abre;
  if (agora) { const sp = emSP(agora); if (sp.dia === dia) inicio = Math.max(abre, minutos(sp.hora)); }
  const st = estado.status || {}, estrelas = estado.estrelas || {}, prios = estado.prioridades || {};
  // ordem da Minha lista (posicao) manda; sem ela, a prioridade escolhida ou sugerida
  const nivel = a => posicao ? (p => p < 0 ? 1e6 : p)(posicao(a)) : NIVEL[prios[a.slug] || (sugestao && sugestao(a))] ?? 1; // Alta 0, Média 1 (padrão), Baixa 2; sem escolha, vale a sugerida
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
  // espia a próxima (a mais perto, 'quero' no empate) sem tirar da lista; `tira` confirma
  const espia = () => {
    const prio = prioridade ? livres.filter(a => prioridade.has(a.slug)) : [];
    const grupo = prio.length ? prio : livres;
    // prioridade da pessoa: Alta antes de Média antes de Baixa; dentro do nível, a mais perto
    const menor = Math.min(...grupo.map(nivel)), base = grupo.filter(a => nivel(a) === menor);
    let best = Infinity;
    for (const a of base) best = Math.min(best, dist(pos, a));
    const cands = base.filter(a => dist(pos, a) <= best + EMPATE || (best === Infinity));
    return cands.find(a => st[a.slug] === 'quero') || cands.reduce((m, a) => dist(pos, a) < dist(pos, m) ? a : m, cands[0]);
  };
  const tira = (escolha) => { livres.splice(livres.indexOf(escolha), 1); if (escolha.x !== undefined) pos = escolha; return escolha; };
  const proxima = () => tira(espia());

  const out = [];
  let t = inicio;
  for (const f of fixos) {
    // encaixa antes do horário fixo enquanto a próxima (mais perto) cabe
    while (livres.length) { const r = espia(), d = dur(r); if (t + d > f.ini) break; tira(r); out.push({ tipo: 'ativacao', ref: r, ini: t, fim: t + d, bloqueia: false }); t += d; }
    out.push({ ...f, conflito: f.ini < t });
    t = Math.max(t, f.fim);
    if (f.tipo === 'ativacao' && f.ref.x !== undefined) pos = f.ref;
  }
  while (livres.length) { const r = proxima(), d = dur(r); out.push({ tipo: 'ativacao', ref: r, ini: t, fim: t + d, bloqueia: false, foraDoHorario: t + d > fecha }); t += d; }

  return [...out, ...lembretes].sort((a, b) => a.ini - b.ini || (a.bloqueia ? -1 : 1))
    .map(i => ({ ...i, ini: hhmm(i.ini), fim: hhmm(i.fim) }));
}
