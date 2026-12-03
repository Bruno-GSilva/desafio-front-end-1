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
