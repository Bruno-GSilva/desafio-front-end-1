// Horários oficiais (CCXP26): qui/sex 12h–21h, sáb 11h–21h, dom 11h–20h.
export const HORARIOS = { '03': ['12:00', '21:00'], '04': ['12:00', '21:00'], '05': ['11:00', '21:00'], '06': ['11:00', '20:00'] };
// Fim da CCXP26 (dom 6/12, 20h em São Paulo): depois disso o app mostra só o aviso de agradecimento.
export const FIM_EVENTO = Date.parse('2026-12-06T20:00:00-03:00');
export const eventoAcabou = (d = new Date()) => d.getTime() >= FIM_EVENTO;
export const DIAS_BRUNO = ['03', '04', '05', '06'];
export const NOME_DIA = { '03': 'Qui 3', '04': 'Sex 4', '05': 'Sáb 5', '06': 'Dom 6' };
export const minutos = s => +s.slice(0, 2) * 60 + +s.slice(3, 5);
export const hhmm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

// Data e hora em São Paulo, independente do fuso do aparelho.
export function emSP(d) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(d).map(x => [x.type, x.value]));
  return { data: `${p.year}-${p.month}-${p.day}`, dia: p.month === '12' ? p.day : null, hora: `${p.hour}:${p.minute}` };
}

export function diaPadrao(agora = new Date()) {
  const { data } = emSP(agora);
  if (data < '2026-12-03') return '03';
  if (data === '2026-12-04') return '04';
  if (data === '2026-12-03') return '03';
  if (data === '2026-12-05') return '05';
  return '06';
}
