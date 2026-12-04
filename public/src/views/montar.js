// "Minha lista": to-do das ativações escolhidas na Caça (status "quero").
// A ordem da lista é a prioridade: a rota "Minhas" segue essa ordem (horários fixos continuam encaixados).
import { esc, tituloCurto, logoDe, blocoLogo } from '../util.js';
import { NOME_DIA } from '../tempo.js';
import { seletorDia, origemAtual } from './hoje.js';
import { filaEstimada, proximoPasso, contaDoDia, duracaoTexto, brindeNoEstande, ordemLista, ordenarPor } from '../montar.js';

const ORDENS = [['distancia', 'Mais perto'], ['fila', 'Menor fila'], ['brinde', 'Brinde primeiro'], ['horario', 'Horário fixo']];
const iniciais = m => m.replace(/[^\p{L}\p{N} ]/gu, '').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();

export function render(root, ctx) {
  root.innerHTML = `<section data-view="montar">
    <h2 class="titulo-montar">Minha lista</h2>
    <p class="sub">A ordem daqui é a sua prioridade: a rota vai nessa ordem. Use ▲ ▼ ou ordene abaixo. Para pôr mais, toque em <b>+ Lista</b> na Caça.</p>
    ${seletorDia(ctx.dia)}
    <div class="ordenar" role="group" aria-label="Ordenar a lista"><span>Ordenar:</span>${ORDENS.map(([k, n]) => `<button type="button" class="chip" data-ordenar="${k}">${n}</button>`).join('')}</div>
    <ol class="todo" id="todo"></ol>
    <div id="feitas"></div>
    <a class="bt-hq add-mais" href="#caca">+ Adicionar ativações na Caça</a>
    <div class="barra-dia" id="barra-dia" role="status" aria-live="polite"></div>
  </section>`;

  const desenhar = () => {
    const est = ctx.store.get(), filas = est.filas || {}, d = ctx.dados.dicas;
    const todas = ordemLista(ctx.dados.ativacoes, est, d);
    const l = todas.filter(a => a.dias.includes(ctx.dia));
    const feitas = ctx.dados.ativacoes.filter(a => est.status[a.slug] === 'feito' && a.dias.includes(ctx.dia));
    root.querySelector('#todo').innerHTML = l.length ? l.map((a, i) => {
      const min = filaEstimada(a, filas, d), r = a.brinde ? null : brindeNoEstande(a, d, ctx.dados.ativacoes, true);
      return `<li class="td">
        <span class="td-n" aria-hidden="true">${i + 1}</span>
        <button type="button" class="td-abrir" data-slug="${esc(a.slug)}">
          ${blocoLogo(logoDe(a.estande, ctx.dados.mapa), 'td-logo') || `<span class="td-logo vazio" aria-hidden="true">${esc(iniciais(a.marca))}</span>`}
          <span class="td-txt"><b>${esc(a.marca)}</b><span>${esc(tituloCurto(a))}</span>
            <small>${[typeof a.estande === 'number' ? `Estande ${a.estande}` : '', a.janela ? `${a.janela.ini}–${a.janela.fim}` : '', a.brinde || r ? `<i class="g">🎁 ${esc(a.brinde || r)}</i>` : ''].filter(Boolean).join(' · ')}</small></span></button>
        <div class="td-acoes">
          <button type="button" class="td-bt" data-mover="${esc(a.slug)}" data-d="-1" aria-label="Subir ${esc(a.marca)}" ${i === 0 ? 'disabled' : ''}>▲</button>
          <button type="button" class="td-bt" data-mover="${esc(a.slug)}" data-d="1" aria-label="Descer ${esc(a.marca)}" ${i === l.length - 1 ? 'disabled' : ''}>▼</button>
        </div>
        <div class="td-base">
          <button type="button" class="td-fila${min >= 60 ? ' longa' : ''}" data-fila="${esc(a.slug)}" aria-label="Fila estimada de ${duracaoTexto(min)}. Tocar para mudar">⏱ ${duracaoTexto(min)}</button>
          <button type="button" class="td-feito" data-feito="${esc(a.slug)}">✓ Já fiz</button>
          <button type="button" class="td-tirar" data-tirar="${esc(a.slug)}" aria-label="Tirar ${esc(a.marca)} da lista">Tirar</button>
        </div></li>`;
    }).join('') : `<li class="vazio">Nada na sua lista de ${NOME_DIA[ctx.dia]}. Na Caça, toque em <b>+ Lista</b> nas ativações que você quer.</li>`;
    root.querySelector('#feitas').innerHTML = feitas.length ? `<details class="feitas"><summary>Feitas em ${NOME_DIA[ctx.dia]} (${feitas.length})</summary><ul>${feitas.map(a => `<li><s>${esc(a.marca)}: ${esc(tituloCurto(a))}</s> <button type="button" class="td-desfazer" data-desfazer="${esc(a.slug)}">Desfazer</button></li>`).join('')}</ul></details>` : '';

    const c = contaDoDia({ dia: ctx.dia, ativacoes: ctx.dados.ativacoes, palcos: ctx.dados.palcos, estado: est, dicas: d, agora: new Date() });
    const barra = root.querySelector('#barra-dia');
    barra.className = 'barra-dia' + (c.escolhidas ? (c.cabe ? ' ok' : ' passa') : ''); barra.hidden = !c.escolhidas;
    barra.innerHTML = c.escolhidas
      ? `<div class="bd-txt"><b>${c.escolhidas} na lista</b> <span class="bd-tempo">· ~${duracaoTexto(c.minutos)}</span>
          <span>${c.cabe ? `cabe em ${NOME_DIA[ctx.dia]} ✓` : `passa ${duracaoTexto(c.passa)} do horário`}</span></div>
         <button type="button" class="bd-ir" data-roteiro>Ver rota</button>` : '';

    const salvar = ordem => { ctx.store.setPref('ordem', ordem); ctx.store.setPref('rota', null); desenhar(); };
    const ordemAtual = () => ordemLista(ctx.dados.ativacoes, ctx.store.get(), d).map(a => a.slug);
    root.querySelectorAll('[data-mover]').forEach(b => b.onclick = () => {
      // move dentro do dia: troca com o vizinho visível
      const vis = l.map(a => a.slug), i = vis.indexOf(b.dataset.mover), viz = vis[i + +b.dataset.d]; if (!viz) return;
      const o = ordemAtual(), x = o.indexOf(b.dataset.mover), y = o.indexOf(viz); [o[x], o[y]] = [o[y], o[x]]; salvar(o);
    });
    root.querySelectorAll('[data-fila]').forEach(b => b.onclick = () => {
      const s = b.dataset.fila; ctx.store.setFila(s, proximoPasso(filaEstimada(ctx.dados.porSlug[s], ctx.store.get().filas || {}, d))); desenhar();
    });
    root.querySelectorAll('[data-feito]').forEach(b => b.onclick = () => {
      const a = ctx.dados.porSlug[b.dataset.feito]; ctx.marcarFeito(a.slug, true); ctx.toast(a.brinde ? `Feito. Brinde: ${a.brinde}` : 'Feito.'); desenhar();
    });
    root.querySelectorAll('[data-tirar]').forEach(b => b.onclick = () => { ctx.store.setStatus(b.dataset.tirar, null); salvar(ordemAtual().filter(s => s !== b.dataset.tirar)); });
    root.querySelectorAll('[data-desfazer]').forEach(b => b.onclick = () => { ctx.store.setStatus(b.dataset.desfazer, 'quero'); desenhar(); });
    root.querySelectorAll('.td-abrir').forEach(b => b.onclick = () => ctx.abrirDetalhe(b.dataset.slug));
    const ir = root.querySelector('[data-roteiro]'); if (ir) ir.onclick = () => { ctx.store.setPref('rota', null); location.hash = '#mapa'; };
    root.querySelectorAll('[data-ordenar]').forEach(b => b.onclick = () => {
      const o = origemAtual(ctx), m = ctx.dados.mapa;
      const novo = ordenarPor(b.dataset.ordenar, l, { origem: o || m.pinos['2'][0], filas: ctx.store.get().filas || {}, dicas: d, fatorY: m.fatorY ?? .3 }).map(a => a.slug);
      salvar([...novo, ...ordemAtual().filter(s => !novo.includes(s))]);
      ctx.toast(`Lista ordenada: ${b.textContent.toLowerCase()}.`);
    });
  };
  ctx.redesenharMontar = desenhar;
  root.querySelectorAll('[data-dia]').forEach(b => b.onclick = () => { ctx.dia = b.dataset.dia; render(root, ctx); });
  desenhar();
}
