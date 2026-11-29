import { esc, local, tituloCurto } from '../util.js';
import { DIAS_BRUNO, NOME_DIA } from '../tempo.js';
import { rodapeBackup, ligarBackup } from './hoje.js';

const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const FILTROS = [
  ['brinde', 'Tem brinde', a => !!a.brinde],
  ['semag', 'Sem agendamento', a => a.agendamento === 'nao'],
  ['pend', 'Pendentes', (a, st) => !st[a.slug] || st[a.slug] === 'quero'],
  ['quero', 'Quero fazer', (a, st) => st[a.slug] === 'quero'],
  ['feito', 'Feitas', (a, st) => st[a.slug] === 'feito'],
  ['domingo', 'Incluir domingo', null],
];

export function render(root, ctx) {
  const f = ctx.filtros;
  root.innerHTML = `<section data-view="caca">
    <div class="busca"><input id="busca" type="search" placeholder="Marca, brinde ou atividade" value="${esc(ctx.busca || '')}" aria-label="Buscar ativações" autocomplete="off">
    <div class="chips" role="group" aria-label="Filtros">${FILTROS.map(([k, n]) => `<button type="button" class="chip" data-f="${k}" aria-pressed="${!!f[k]}">${n}</button>`).join('')}</div></div>
    <div class="lista" id="lista"></div>
    ${rodapeBackup(ctx.store)}</section>`;
  const desenhar = () => {
    const st = ctx.store.get().status, q = norm(ctx.busca || '');
    let l = ctx.dados.ativacoes.filter(a => f.domingo || a.dias.some(d => DIAS_BRUNO.includes(d)));
    for (const [k, , fn] of FILTROS) if (f[k] && fn) l = l.filter(a => fn(a, st));
    if (q) l = l.filter(a => norm([a.marca, a.titulo, a.brinde || '', a.descricao, a.tipos.join(' ')].join(' ')).includes(q));
    const peso = a => (st[a.slug] === 'feito' || st[a.slug] === 'pular' ? 2 : 0) + (a.brinde ? 0 : 1);
    l.sort((a, b) => peso(a) - peso(b) || a.marca.localeCompare(b.marca));
    const dias = a => a.dias.length === 4 ? 'Todos os dias' : a.dias.length ? a.dias.map(d => NOME_DIA[d]).join(', ') : 'Fora dos dias do evento';
    root.querySelector('#lista').innerHTML = l.length ? l.map(a => {
      const s = st[a.slug];
      return `<button type="button" class="cartao${s ? ' ' + s : ''}" data-slug="${esc(a.slug)}">
        ${s === 'feito' ? '<span class="selo feito">FEITO</span>' : s === 'quero' ? '<span class="selo quero">QUERO</span>' : ''}
        <div class="marca">${esc(a.marca)}</div><div class="t">${esc(tituloCurto(a))}</div>
        <div class="m">${esc(local(a, ctx.dados.mapa))} · ${dias(a)}${a.janela ? ` · ${a.janela.ini}–${a.janela.fim}` : ''}${a.agendamento !== 'nao' ? ' · agendamento' : ''}</div>
        <span class="brinde${a.brinde ? '' : ' sem'}">${a.brinde ? '🎁 ' + esc(a.brinde) : 'Brinde não informado'}</span></button>`;
    }).join('') : '<p class="vazio">Nenhuma ativação com esses filtros. Tire um filtro ou mude a busca.</p>';
    root.querySelectorAll('.cartao').forEach(c => c.onclick = () => ctx.abrirDetalhe(c.dataset.slug));
  };
  root.querySelector('#busca').oninput = e => { ctx.busca = e.target.value; desenhar(); };
  root.querySelectorAll('.chip').forEach(c => c.onclick = () => { f[c.dataset.f] = !f[c.dataset.f]; c.setAttribute('aria-pressed', !!f[c.dataset.f]); desenhar(); });
  ctx.redesenharLista = desenhar;
  desenhar();
  ligarBackup(root, ctx);
}
