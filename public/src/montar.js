// "Montar meu dia": quanto tempo cada ativação escolhida deve tomar e se tudo cabe no dia.
import { HORARIOS, minutos, emSP } from './tempo.js';

export const PASSOS_FILA = [15, 30, 60, 120];
export const CAMINHADA = 5;          // minutos entre um estande e outro
const PADRAO = { nao: 20, app: 30, misto: 45 };

/** Fila estimada (min): a escolha da pessoa > relato dos grupos (dicas.filas por estande) > tipo de agendamento > 20. */
export function filaEstimada(a, filas = {}, dicas = null) {
  if (filas && filas[a.slug]) return filas[a.slug];
  const rel = dicas?.filas?.[a.estande];
  if (rel) return rel;
  if (a.senha) return 30;
  return PADRAO[a.agendamento] ?? 20;
}
/** Próximo passo do botão ⏱ (15 → 30 → 60 → 120 → 15). */
export const proximoPasso = m => PASSOS_FILA.find(p => p > m) ?? PASSOS_FILA[0];

/** Duração de uma parada no roteiro: fila + caminhada. */
export const duracaoDe = (filas, dicas) => a => filaEstimada(a, filas, dicas) + CAMINHADA;

/** Conta do dia: escolhidas (Quero, não feitas), minutos somados e o tempo que o dia ainda tem. */
export function contaDoDia({ dia, ativacoes, palcos, estado, dicas, agora }) {
  const st = estado.status || {}, estrelas = estado.estrelas || {}, filas = estado.filas || {};
  const lista = ativacoes.filter(a => a.dias.includes(dia) && st[a.slug] === 'quero');
  const minutosTotal = lista.reduce((s, a) => s + filaEstimada(a, filas, dicas) + CAMINHADA, 0);
  const [abre, fecha] = HORARIOS[dia].map(minutos);
  let inicio = abre;
  if (agora) { const sp = emSP(agora); if (sp.dia === dia) inicio = Math.max(abre, minutos(sp.hora)); }
  const paineis = palcos.filter(p => p.dia === dia && estrelas[p.id]?.modo === 'garantir')
    .reduce((s, p) => s + Math.max(0, minutos(p.fim) - Math.max(inicio, minutos(p.ini) - (estrelas[p.id].filaMin ?? 60))), 0);
  const disponivel = Math.max(0, fecha - inicio - paineis);
  return { escolhidas: lista.length, minutos: minutosTotal, disponivel, cabe: minutosTotal <= disponivel, passa: Math.max(0, minutosTotal - disponivel), lista };
}

/** "2h10", "45 min". */
export const duracaoTexto = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`;

/** Brinde que exige compra (ou é desconto). Olha só o texto do brinde. */
export const naCompra = a => !!a.brinde && (!!a.compra || /\bcompr|R\$\s?\d|desconto/i.test(a.brinde));

/** Brindes pegos (feito) de todas as ativações com brinde nos dias do evento, e quantas ainda estão em "Quero". */
export function progressoBrindes(ativacoes, status = {}) {
  const l = ativacoes.filter(a => a.brinde && a.dias.length);
  return { pegos: l.filter(a => status[a.slug] === 'feito').length, total: l.length, quero: l.filter(a => status[a.slug] === 'quero').length };
}

/** Brindes do guia (dicas com origem) em estandes que não têm ativação com brinde no site. */
export function outrosBrindes(ativacoes, dicas) {
  // Estandes com ativação já mostram o brinde no próprio card (site ou brindeNoEstande).
  const com = new Set(ativacoes.map(a => a.estande));
  return (dicas?.dicas || []).filter(x => x.marca && x.tipo === 'brinde' && !com.has(x.estande));
}

/** Quando o site não diz o brinde: o que os grupos ou o guia Jovvi relataram no mesmo estande.
 *  Se o relato cita o nome de uma ativação do estande (ex.: "Resident Evil"), vale só para ela; senão, para todas do estande. */
const PALAVRA = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const VAZIAS = new Set(['para', 'com', 'sua', 'seu', 'dos', 'das', 'que', 'uma', 'experience', 'experiencia', 'desafio', 'games', 'game', 'antes', 'lancamento', 'king']);
const chaves = a => PALAVRA(a.titulo || '').split(/[^a-z0-9]+/).filter(w => w.length >= 4 && !VAZIAS.has(w));
/** Dicas do estande que falam desta ativação (ou do estande em geral, sem citar outra ativação dele). */
export function dicasDaAtivacao(a, dicas, ativacoes = []) {
  if (typeof a.estande !== 'number') return [];
  const vizinhas = ativacoes.filter(x => x.estande === a.estande);
  return (dicas?.dicas || []).filter(x => x.estande === a.estande).filter(x => {
    const t = PALAVRA(x.texto), cita = vizinhas.filter(v => chaves(v).some(w => t.includes(w)));
    return !cita.length || cita.some(v => v.slug === a.slug);
  });
}
export function brindeNoEstande(a, dicas, ativacoes = [], curto = false) {
  if (a.brinde || typeof a.estande !== 'number') return null;
  const l = dicasDaAtivacao(a, dicas, ativacoes).filter(x => x.tipo === 'brinde');
  return l.length ? l.map(x => (curto && x.curto) || x.texto).join(curto ? ' · ' : ' ') : null;
}

/** Prioridade sugerida quando a pessoa não escolheu: os concorridos primeiro.
 *  Alta: grandes estúdios/streamings, escape rooms (grupos lentos), fila estimada de 1h+, agendamento obrigatório ou brinde que acaba.
 *  Baixa: fila curta, sem agendamento, sem senha e sem horário fixo (dá para fazer a qualquer hora). */
const ESTUDIOS = /warner|hbo|prime video|amazon prime|paramount|disney|netflix|crunchyroll|globoplay|sony|marvel|nintendo/i;
const ACABA = /primeir[oa]s|esgot|enquanto dur|limitad|vagas/i;
export function sugerirPrioridade(a, filas = {}, dicas = null) {
  const f = filaEstimada(a, filas, dicas);
  if (ESTUDIOS.test(a.marca) || /escape room|escape game/i.test(a.titulo || '') || f >= 60 || a.agendamento === 'app' || ACABA.test(a.brinde || '')) return 'alta';
  if (f <= 20 && a.agendamento === 'nao' && !a.senha && !a.janela) return 'baixa';
  return 'media';
}
/** Prioridade que vale: a escolhida pela pessoa ou a sugerida. */
export const prioridadeDe = (a, estado, dicas) => estado.prioridades?.[a.slug] || sugerirPrioridade(a, estado.filas || {}, dicas);

// ---------- Minha lista (to-do das ativações escolhidas) ----------
const RANK = { alta: 0, media: 1, baixa: 2 };
/** Ativações escolhidas (Quero) na ordem da pessoa; as que ainda não têm lugar entram no fim, das mais concorridas para as mais tranquilas. */
export function ordemLista(ativacoes, estado, dicas) {
  const st = estado.status || {}, salva = estado.prefs?.ordem || [];
  const quero = ativacoes.filter(a => st[a.slug] === 'quero'), pos = new Map(salva.map((s, i) => [s, i]));
  const novas = quero.filter(a => !pos.has(a.slug)).sort((a, b) => RANK[prioridadeDe(a, estado, dicas)] - RANK[prioridadeDe(b, estado, dicas)]);
  return [...quero.filter(a => pos.has(a.slug)).sort((a, b) => pos.get(a.slug) - pos.get(b.slug)), ...novas];
}
/** Sobe (-1) ou desce (+1) um item uma posição. */
export function mover(ordem, slug, d) {
  const l = [...ordem], i = l.indexOf(slug), j = i + d;
  if (i < 0 || j < 0 || j >= l.length) return l;
  [l[i], l[j]] = [l[j], l[i]]; return l;
}
/** Ordena a lista por um critério: distancia (encadeia o mais perto), fila (menor primeiro), brinde (com brinde primeiro), horario (horário fixo primeiro). */
export function ordenarPor(criterio, lista, { origem = null, filas = {}, dicas = null, fatorY = 0.3 } = {}) {
  const l = [...lista];
  if (criterio === 'distancia') {
    const d = (p, q) => Math.hypot(p.x - q.x, (p.y - q.y) * fatorY), saida = [];
    let at = origem || l[0], resto = l.filter(a => a.x !== undefined); const sem = l.filter(a => a.x === undefined);
    while (resto.length) { resto.sort((a, b) => d(at, a) - d(at, b)); at = resto.shift(); saida.push(at); }
    return [...saida, ...sem];
  }
  if (criterio === 'fila') return l.sort((a, b) => filaEstimada(a, filas, dicas) - filaEstimada(b, filas, dicas));
  if (criterio === 'brinde') return l.sort((a, b) => !!b.brinde - !!a.brinde);
  if (criterio === 'horario') return l.sort((a, b) => (a.janela ? a.janela.ini : '99') .localeCompare(b.janela ? b.janela.ini : '99'));
  return l;
}

/** Fotos de brinde (guia Caçadores de Brindes) desta ativação: as que citam o título dela, ou as gerais do estande. */
export function fotosDaAtivacao(a, dicas, ativacoes = []) {
  const doEst = (dicas?.fotos || []).filter(f => f.estande === a.estande);
  const palavras = f => PALAVRA(f.ativacao || '').split(/[^a-z0-9]+/).filter(w => w.length >= 4);
  const dona = f => { const p = palavras(f); if (!p.length) return null; return ativacoes.find(v => v.estande === a.estande && p.every(w => PALAVRA(v.titulo).includes(w))) || null; };
  return doEst.filter(f => { const v = dona(f); return !v || v.slug === a.slug; });
}
