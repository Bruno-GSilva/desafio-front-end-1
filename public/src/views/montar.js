// "Montar meu dia": cartões grandes para escolher as ativações do dia, com fila estimada
// e uma barra que diz se tudo cabe. Escolher = status "quero" (é o que a rota "Minhas" usa).
import { esc, tituloCurto, logoDe, blocoLogo } from '../util.js';
import { NOME_DIA } from '../tempo.js';
import { seletorDia } from './hoje.js';
import { filaEstimada, proximoPasso, contaDoDia, duracaoTexto, naCompra, brindeNoEstande, sugerirPrioridade } from '../montar.js';
import { tagBrinde } from './caca.js';

const NOME_PRIO = { alta: '▲ Alta', media: '● Média', baixa: '▼ Baixa' };
const PROXIMA_PRIO = { media: 'alta', alta: 'baixa', baixa: 'media' };
const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const MARVEL = /marvel|vingador|avenger|doutor destino|doomsday|x-men|homem-aranha|deadpool|wolverine/i;
const CHIPS = [
  ['escolhidas', 'Escolhidas', (a, st) => st[a.slug] === 'quero'],
  ['brinde', 'Com brinde', a => !!a.brinde],
  ['gratis', 'Brinde grátis', a => !!a.brinde && !naCompra(a)],
  ['semag', 'Sem agendamento', a => a.agendamento === 'nao'],
  ['marvel', 'Marvel', a => MARVEL.test(a.titulo + ' ' + a.descricao), dia => dia === '03'],
];

export function render(root, ctx) {
  const f = ctx.filtrosMontar || (ctx.filtrosMontar = {});
  root.innerHTML = `<section data-view="montar">
    <h2 class="titulo-montar">Montar meu dia</h2>
    <p class="sub">Toque para escolher. ⏱ = fila estimada; o selo = prioridade (toque para mudar).</p>
    ${seletorDia(ctx.dia)}
    <div class="busca"><input id="busca-montar" type="search" placeholder="Buscar marca ou brinde" value="${esc(ctx.buscaMontar || '')}" aria-label="Buscar ativações" autocomplete="off">
    <div class="chips" role="group" aria-label="Filtros">${CHIPS.filter(c => !c[3] || c[3](ctx.dia)).map(([k, n]) => `<button type="button" class="chip" data-f="${k}" aria-pressed="${!!f[k]}">${n}</button>`).join('')}</div></div>
    <div class="lista-montar" id="lista-montar"></div>
    <div class="barra-dia" id="barra-dia" role="status" aria-live="polite"></div>
  </section>`;

  let ordemFixa = null;
  const ordem = (l, st) => {
    if (!ordemFixa) ordemFixa = new Map([...ctx.dados.ativacoes].sort((a, b) => (st[b.slug] === 'quero') - (st[a.slug] === 'quero') || (!!b.brinde - !!a.brinde) || a.marca.localeCompare(b.marca)).map((a, i) => [a.slug, i]));
    return a => ordemFixa.get(a.slug);
  };
  const desenhar = () => {
    const est = ctx.store.get(), st = est.status, filas = est.filas || {}, prios = est.prioridades || {}, q = norm(ctx.buscaMontar || '');
    let l = ctx.dados.ativacoes.filter(a => a.dias.includes(ctx.dia) && st[a.slug] !== 'feito' && st[a.slug] !== 'pular');
    for (const [k, , fn, so] of CHIPS) if (f[k] && (!so || so(ctx.dia))) l = l.filter(a => fn(a, st));
    if (q) l = l.filter(a => norm([a.marca, a.titulo, a.brinde || ''].join(' ')).includes(q));
    // ordem fixa enquanto a tela está aberta (escolhidas primeiro só ao abrir), pra o cartão não pular ao tocar
    const pos = ordem(l, st); l.sort((a, b) => pos(a) - pos(b));
    root.querySelector('#lista-montar').innerHTML = l.length ? l.map(a => {
      const sel = st[a.slug] === 'quero', min = filaEstimada(a, filas, ctx.dados.dicas);
      return `<div class="cm${sel ? ' sel' : ''}">
        <button type="button" class="cm-toggle" data-escolher="${esc(a.slug)}" aria-pressed="${sel}" aria-label="${sel ? 'Tirar' : 'Pôr'} ${esc(a.marca)} ${sel ? 'do' : 'no'} meu dia">
          ${blocoLogo(logoDe(a.estande, ctx.dados.mapa), 'cm-logo') || `<span class="cm-logo vazio" aria-hidden="true">${esc(a.marca.replace(/[^\p{L}\p{N} ]/gu, '').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase())}</span>`}
          <span class="cm-txt"><span class="marca">${esc(a.marca)}</span><span class="t">${esc(tituloCurto(a))}</span>
          ${a.brinde ? `<span class="gift">Brinde: ${esc(a.brinde)}</span>` : (r => r ? `<span class="gift relato">Brinde (grupo): ${esc(r)}</span>` : '')(brindeNoEstande(a, ctx.dados.dicas, ctx.dados.ativacoes, true))}
          <span class="cm-tags">${tagBrinde(a)}${a.extra ? '<span class="tag extra">Fora do site</span>' : ''}${typeof a.estande === 'number' ? `<span class="tag">Estande ${a.estande}</span>` : ''}${a.agendamento !== 'nao' ? '<span class="tag">Agendamento</span>' : ''}${a.janela ? `<span class="tag">${a.janela.ini}–${a.janela.fim}</span>` : ''}</span></span>
          <span class="cm-marca" aria-hidden="true">${sel ? '✓' : '+'}</span></button>
        <div class="cm-base"><button type="button" class="cm-fila${min >= 60 ? ' longa' : ''}" data-fila="${esc(a.slug)}" aria-label="Fila estimada de ${duracaoTexto(min)}. Tocar para mudar">⏱ ${duracaoTexto(min)}${min >= 60 ? ' · vá cedo' : ''}</button>
        ${sel ? ((n, sug) => `<button type="button" class="cm-prio p-${n}${sug ? ' sug' : ''}" data-prio="${esc(a.slug)}" data-atual="${n}" aria-label="Prioridade ${NOME_PRIO[n]}${sug ? ' (sugerida)' : ''}. Tocar para mudar">${NOME_PRIO[n]}${sug ? '<small>sugerida</small>' : ''}</button>`)(prios[a.slug] || sugerirPrioridade(a, filas, ctx.dados.dicas), !prios[a.slug]) : ''}</div>
      </div>`;
    }).join('') : '<p class="vazio">Nada com esses filtros. Tire um filtro ou mude a busca.</p>';

    const c = contaDoDia({ dia: ctx.dia, ativacoes: ctx.dados.ativacoes, palcos: ctx.dados.palcos, estado: est, dicas: ctx.dados.dicas, agora: new Date() });
    const barra = root.querySelector('#barra-dia');
    barra.className = 'barra-dia' + (c.escolhidas ? (c.cabe ? ' ok' : ' passa') : ''); barra.hidden = !c.escolhidas;
    barra.innerHTML = c.escolhidas
      ? `<div class="bd-txt"><b>${c.escolhidas} ${c.escolhidas === 1 ? "escolhida" : "escolhidas"}</b> <span class="bd-tempo">· ~${duracaoTexto(c.minutos)}</span>
          <span>${c.cabe ? `cabe em ${NOME_DIA[ctx.dia]} ✓` : `passa ${duracaoTexto(c.passa)} do horário`}</span></div>
         <button type="button" class="bd-ir" data-roteiro>Ver meu roteiro</button>`
      : `<div class="bd-txt">Escolha as ativações de ${NOME_DIA[ctx.dia]}</div>`;

    root.querySelectorAll('[data-escolher]').forEach(b => b.onclick = () => {
      const s = b.dataset.escolher, ja = ctx.store.get().status[s] === 'quero';
      ctx.store.setStatus(s, ja ? null : 'quero'); ctx.store.setPref('rota', null); desenhar();
    });
    root.querySelectorAll('[data-prio]').forEach(b => b.onclick = () => {
      const s = b.dataset.prio, atual = b.dataset.atual || 'media';
      ctx.store.setPrioridade(s, PROXIMA_PRIO[atual]); desenhar();
    });
    root.querySelectorAll('[data-fila]').forEach(b => b.onclick = () => {
      const s = b.dataset.fila, a = ctx.dados.porSlug[s], atual = filaEstimada(a, ctx.store.get().filas || {}, ctx.dados.dicas);
      ctx.store.setFila(s, proximoPasso(atual)); desenhar();
    });
    const ir = root.querySelector('[data-roteiro]'); if (ir) ir.onclick = () => { ctx.store.setPref('rota', null); ctx.focoRota = true; location.hash = '#hoje'; };
  };

  root.querySelector('#busca-montar').oninput = e => { ctx.buscaMontar = e.target.value; desenhar(); };
  root.querySelectorAll('.chip').forEach(c => c.onclick = () => { f[c.dataset.f] = !f[c.dataset.f]; c.setAttribute('aria-pressed', !!f[c.dataset.f]); desenhar(); });
  root.querySelectorAll('[data-dia]').forEach(b => b.onclick = () => { ctx.dia = b.dataset.dia; render(root, ctx); });
  desenhar();
}
