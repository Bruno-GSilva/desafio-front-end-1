import { esc } from '../util.js';
import { espelhos } from '../guia.js';
import { seletorDia } from './hoje.js';

const PADRAO_FILA = { thunder: 120, omelete: 60 };

export function render(root, ctx) {
  if (ctx.palcoAlvo) { const p = ctx.dados.palcos.find(x => x.id === ctx.palcoAlvo); if (p) { ctx.dia = p.dia; ctx.palco = p.palco; } }
  ctx.palco ||= 'thunder';
  const estrelas = ctx.store.get().estrelas;
  const espelho = espelhos(ctx.dados.palcos);
  const lista = ctx.dados.palcos.filter(p => p.dia === ctx.dia && p.palco === ctx.palco);
  root.innerHTML = `<section data-view="palcos">
    ${seletorDia(ctx.dia)}
    <div class="seg" role="group" aria-label="Palco">
      <button type="button" data-palco="thunder" aria-pressed="${ctx.palco === 'thunder'}">Thunder</button>
      <button type="button" data-palco="omelete" aria-pressed="${ctx.palco === 'omelete'}">Omelete</button></div>
    <p class="sub">Dê estrela no que vocês querem ver. <b>Garantir</b> reserva o tempo de fila no roteiro; <b>Se der</b> só lembra o horário.</p>
    <div>${lista.map(p => {
      const e = estrelas[p.id], breve = /^Em breve/.test(p.titulo), t = espelho.get(p.id);
      const desc = t ? `<div class="d espelho">No site oficial, esse tema também está no <b>Palco Thunder às ${t.ini}</b>. Os horários não batem: confira no app oficial onde ficam os convidados antes de pegar fila. <button type="button" class="link" data-thunder="${t.id}">Ver no Thunder</button></div>`
        : p.descricao ? `<div class="d">${esc(p.descricao)}</div>` : '';
      return `<div class="sessao${breve ? ' breve' : ''}" id="s-${p.id}"><div class="hora">${p.ini}<small>até ~${p.fim}</small></div>
        <div><div class="t">${esc(p.titulo)}</div>${desc}</div>
        <button type="button" class="estrela" data-id="${p.id}" aria-pressed="${!!e}" aria-label="Estrela em ${esc(p.titulo)}">${e ? '★' : '☆'}</button>
        ${e ? `<div class="cfg"><div class="modo" role="group" aria-label="Prioridade">
            <button type="button" data-id="${p.id}" data-modo="garantir" aria-pressed="${e.modo === 'garantir'}">Garantir</button>
            <button type="button" data-id="${p.id}" data-modo="se-der" aria-pressed="${e.modo === 'se-der'}">Se der</button></div>
          ${e.modo === 'garantir' ? `<label>Chegar <input type="number" inputmode="numeric" min="0" max="300" step="15" value="${e.filaMin}" data-fila="${p.id}"> min antes</label>` : ''}</div>` : ''}
      </div>`;
    }).join('') || '<p class="vazio">Sem sessões publicadas para esse dia.</p>'}</div>
    <p class="aviso">Programação do site da CCXP (atualizada em 29/11). O fim de cada painel é estimado pelo início do seguinte.</p>
  </section>`;
  const set = (id, v) => { ctx.store.setEstrela(id, v); render(root, ctx); };
  root.querySelectorAll('[data-dia]').forEach(b => b.onclick = () => { ctx.dia = b.dataset.dia; ctx.palcoAlvo = null; render(root, ctx); });
  root.querySelectorAll('[data-palco]').forEach(b => b.onclick = () => { ctx.palco = b.dataset.palco; ctx.palcoAlvo = null; render(root, ctx); });
  root.querySelectorAll('[data-thunder]').forEach(b => b.onclick = () => { ctx.palcoAlvo = b.dataset.thunder; render(root, ctx); });
  root.querySelectorAll('.estrela').forEach(b => b.onclick = () => {
    const p = ctx.dados.palcos.find(x => x.id === b.dataset.id);
    set(p.id, estrelas[p.id] ? null : { modo: 'garantir', filaMin: PADRAO_FILA[p.palco] });
  });
  root.querySelectorAll('[data-modo]').forEach(b => b.onclick = () => set(b.dataset.id, { ...estrelas[b.dataset.id], modo: b.dataset.modo }));
  root.querySelectorAll('[data-fila]').forEach(i => i.onchange = () => set(i.dataset.fila, { ...estrelas[i.dataset.fila], filaMin: Math.max(0, Math.min(300, +i.value || 0)) }));
  if (ctx.palcoAlvo) { root.querySelector('#s-' + CSS.escape(ctx.palcoAlvo))?.scrollIntoView({ block: 'center' }); ctx.palcoAlvo = null; }
}
