import { esc, local, tituloCurto } from '../util.js';
import { DIAS_BRUNO, NOME_DIA } from '../tempo.js';
import { ICONE_CHECK } from './hoje.js';
import { naCompra, progressoBrindes, outrosBrindes, brindeNoEstande } from '../montar.js';

/** Etiqueta Grátis / Na compra para quem tem brinde. */
export const tagBrinde = a => !a.brinde ? '' : naCompra(a) ? '<span class="tag compra">Na compra</span>' : '<span class="tag gratis">Grátis</span>';

const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const FILTROS = [
  ['brinde', 'Tem brinde', a => !!a.brinde],
  ['gratis', 'Brinde grátis', a => !!a.brinde && !naCompra(a)],
  ['marvel', 'Marvel', a => /marvel|vingador|avenger|doutor destino|doomsday|x-men|homem-aranha|deadpool|wolverine/i.test(a.titulo + ' ' + a.descricao)],
  ['semag', 'Sem agendamento', a => a.agendamento === 'nao'],
  ['pend', 'Faltam', (a, st) => !st[a.slug] || st[a.slug] === 'quero'],
  ['quero', 'Quero fazer', (a, st) => st[a.slug] === 'quero'],
  ['feito', 'Já fiz', (a, st) => st[a.slug] === 'feito'],
];

export function render(root, ctx) {
  const f = ctx.filtros;
  root.innerHTML = `<section data-view="caca">
    <a class="bt-montar" href="#montar"><b>Minha lista</b><span>Ordene suas ativações e veja se cabe no dia</span></a>
    <div class="progresso" id="progresso" role="status"></div>
    <div class="busca"><input id="busca" type="search" placeholder="Buscar marca, brinde ou atividade" value="${esc(ctx.busca || '')}" aria-label="Buscar ativações" autocomplete="off">
    <div class="chips" role="group" aria-label="Filtros">${FILTROS.map(([k, n]) => `<button type="button" class="chip" data-f="${k}" aria-pressed="${!!f[k]}">${n}</button>`).join('')}</div></div>
    <div class="lista" id="lista"></div>
    <div id="outros"></div>
    </section>`;
  const desenhar = () => {
    const st = ctx.store.get().status, q = norm(ctx.busca || '');
    let l = ctx.dados.ativacoes.filter(a => a.dias.some(d => DIAS_BRUNO.includes(d)));
    for (const [k, , fn] of FILTROS) if (f[k] && fn) l = l.filter(a => fn(a, st));
    if (q) l = l.filter(a => norm([a.marca, a.titulo, a.brinde || '', a.descricao, a.tipos.join(' ')].join(' ')).includes(q));
    const peso = a => (st[a.slug] === 'feito' || st[a.slug] === 'pular' ? 2 : 0) + (a.brinde ? 0 : 1);
    l.sort((a, b) => peso(a) - peso(b) || a.marca.localeCompare(b.marca));
    const dias = a => a.dias.length === 4 ? 'Todos os dias' : a.dias.length ? a.dias.map(d => NOME_DIA[d]).join(', ') : 'Fora dos dias do evento';
    root.querySelector('#lista').innerHTML = (l.length ? `<p class="conta">${l.length} ${l.length === 1 ? 'ativação' : 'ativações'}</p>` : '') + (l.length ? l.map(a => {
      const s = st[a.slug];
      return `<div class="cartao${s ? ' ' + s : ''}">
        <button type="button" class="check" data-feito="${esc(a.slug)}" aria-pressed="${s === 'feito'}" aria-label="${s === 'feito' ? 'Desmarcar' : 'Marcar'} ${esc(a.marca)} como feito">${ICONE_CHECK}</button>
        <button type="button" class="abrir" data-slug="${esc(a.slug)}">
          <div class="marca">${esc(a.marca)}</div><div class="t">${esc(tituloCurto(a))}</div>
          <div class="onde">${esc(local(a, ctx.dados.mapa))}. ${dias(a)}${a.janela ? `, ${a.janela.ini} às ${a.janela.fim}` : ''}.</div>
          ${(() => { const r = brindeNoEstande(a, ctx.dados.dicas, ctx.dados.ativacoes, true); return a.brinde ? `<div class="gift">Brinde: ${esc(a.brinde)}</div>` : r ? `<div class="gift relato">Brinde (grupo): ${esc(r)}</div>` : '<div class="gift sem">Brinde não informado pelo site</div>'; })()}
          ${tagBrinde(a)}${a.extra ? '<span class="tag extra">Fora do site oficial</span>' : ''}${a.agendamento !== 'nao' ? '<span class="tag">Agendamento</span>' : ''}</button>
        ${s !== 'feito' ? `<button type="button" class="add-lista${s === 'quero' ? ' on' : ''}" data-lista="${esc(a.slug)}" aria-pressed="${s === 'quero'}">${s === 'quero' ? '✓ Na lista' : '+ Lista'}</button>` : ''}</div>`;
    }).join('') : '<p class="vazio">Nenhuma ativação com esses filtros. Tire um filtro ou mude a busca.</p>');
    const pr = progressoBrindes(ctx.dados.ativacoes, st), pct = pr.total ? Math.round(pr.pegos * 100 / pr.total) : 0;
    root.querySelector('#progresso').innerHTML = `<div class="pr-txt"><b>Peguei ${pr.pegos} de ${pr.total} brindes</b><span>${pr.quero ? `faltam ${pr.quero} que você quer` : `${pct}%`}</span></div>
      <div class="pr-barra" aria-hidden="true"><i style="width:${pct}%"></i></div>`;
    const ou = (f.pend || f.quero || f.feito || f.semag || f.marvel) ? [] : outrosBrindes(ctx.dados.ativacoes, ctx.dados.dicas).filter(x => !(f.gratis && x.compra) && (!q || norm(`${x.marca} ${x.texto} ${x.curto || ''}`).includes(q)));
    const vz = root.querySelector('#lista .vazio'); if (vz && ou.length) vz.textContent = 'Nenhuma ativação do site com essa busca. Veja os brindes de estande abaixo.';
    root.querySelector('#outros').innerHTML = ou.length ? `<h3 class="outros-t">Outros brindes nos estandes</h3><p class="conta">Não estão na lista de ativações do site. Fonte: guia Jovvi e grupos, não oficial.</p>
      <ul class="outros">${ou.map(x => `<li><b>${esc(x.marca)}</b> · estande ${x.estande} ${x.compra ? '<span class="tag compra">Na compra</span>' : '<span class="tag gratis">Grátis</span>'}<br>${esc(x.texto)}</li>`).join('')}</ul>` : '';
    root.querySelectorAll('.cartao .abrir').forEach(c => c.onclick = () => ctx.abrirDetalhe(c.dataset.slug));
    root.querySelectorAll('[data-lista]').forEach(b => b.onclick = () => {
      const s = b.dataset.lista, ja = ctx.store.get().status[s] === 'quero';
      ctx.store.setStatus(s, ja ? null : 'quero'); ctx.store.setPref('rota', null);
      if (!ja) ctx.toast('Na sua lista. Ordene em Minha lista.');
      desenhar();
    });
    root.querySelectorAll('.cartao .check').forEach(c => c.onclick = () => {
      const slug = c.dataset.feito, agora = ctx.store.get().status[slug] === 'feito' ? null : 'feito';
      ctx.marcarFeito(slug, !!agora); desenhar();
      if (agora) { const a = ctx.dados.porSlug[slug]; ctx.toast(a.brinde ? `Feito. Brinde: ${a.brinde}` : 'Feito.'); }
    });
  };
  root.querySelector('#busca').oninput = e => { ctx.busca = e.target.value; desenhar(); };
  root.querySelectorAll('.chip').forEach(c => c.onclick = () => { f[c.dataset.f] = !f[c.dataset.f]; c.setAttribute('aria-pressed', !!f[c.dataset.f]); desenhar(); });
  ctx.redesenharLista = desenhar;
  desenhar();
}
