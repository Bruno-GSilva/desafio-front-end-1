import { esc, md, local, logoDe, blocoLogo } from '../util.js';
import { brindeNoEstande } from '../montar.js';
import { NOME_DIA } from '../tempo.js';

const sv = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const IC = {
  onde: sv('<path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>'),
  quando: sv('<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
  agenda: sv('<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z"/><path d="M14 7v10" stroke-dasharray="2 2"/>'),
  alerta: sv('<path d="M12 3 2.5 20h19z"/><path d="M12 10v4M12 17v.5"/>'),
  brinde: sv('<rect x="3.5" y="9" width="17" height="11" rx="1.5"/><path d="M2.5 9h19M12 9v11M12 9S10.5 4 8 4.5 7.5 9 12 9zm0 0s1.5-5 4-4.5S16.5 9 12 9z"/>'),
};
const sheet = () => document.getElementById('sheet');

// O que os grupos da CCXP no WhatsApp e o guia da Jovvi falaram deste estande (data/dicas.json). Não oficial.
function blocoGrupo(a, d, ativacoes = []) {
  if (!d || typeof a.estande !== 'number') return '';
  const ag = d.agendamentos.filter(x => x.estande === a.estande), brinde = brindeNoEstande(a, d, ativacoes) || '', comoP = a.comoParticipar || '';
  const di = d.dicas.filter(x => x.estande === a.estande && !(brinde && brinde.includes(x.texto)) && !(a.extra && comoP.includes(x.texto.slice(0, 40))));
  const ags = a.extra ? [] : ag;
  if (!ags.length && !di.length) return '';
  const grupo = ags.length || di.some(x => !x.origem), guia = di.some(x => x.origem);
  return `<div class="bloco grupo"><h3>${grupo && !guia ? 'Dica do grupo' : 'Dicas'}</h3>
    ${ags.map(x => `<p>${x.obs ? esc(x.obs) : 'Tem agendamento no site da marca.'}${x.url ? ` <a href="${esc(x.url)}" target="_blank" rel="noopener">Abrir agendamento</a>` : ''}</p>`).join('')}
    ${di.map(x => `<p>${x.compra ? '<span class="tag compra">Na compra</span> ' : ''}${esc(x.texto)}${x.origem ? ' <span class="de">(guia Jovvi)</span>' : ''}</p>`).join('')}
    ${grupo ? '<p class="fonte">Grupo: relato de participantes no WhatsApp, não oficial.</p>' : ''}
    ${guia ? `<p class="fonte">Guia Jovvi: ${esc(d.origens?.jovvi || 'guia de fãs, não oficial.')}</p>` : ''}</div>`;
}

export function fecharDetalhe() { const s = sheet(); s.hidden = true; s.innerHTML = ''; }

export function abrirDetalhe(slug, ctx) {
  const a = ctx.dados.porSlug[slug]; if (!a) return;
  const s = sheet();
  const desenhar = () => {
    const est = ctx.store.get(), st = est.status[slug];
    const dias = a.dias.length === 4 ? 'Todos os dias (3 a 6/12)' : a.dias.length ? a.dias.map(d => NOME_DIA[d]).join(', ') : 'Fora dos dias abertos ao público';
    const ag = { nao: 'Não precisa: fila por ordem de chegada', app: 'Só com agendamento pelo app oficial da CCXP', misto: 'Agendamento pelo app ou fila no local' }[a.agendamento];
    const grupoBrinde = !a.brinde && brindeNoEstande(a, ctx.dados.dicas, ctx.dados.ativacoes);
    const brinde = a.brinde || grupoBrinde;
    const fonteBrinde = a.brinde ? (a.extra ? `${a.fonte.url ? `<a href="${esc(a.fonte.url)}" target="_blank" rel="noopener">${esc(a.fonte.rotulo)}</a>` : esc(a.fonte.rotulo)}` : 'Site oficial da CCXP') : 'Relato dos grupos de WhatsApp, não oficial';
    // brinde dos grupos vem como frases soltas: uma por linha
    const itensBrinde = String(brinde || '').split(/(?<=[.;])\s+(?=[A-ZÀ-Ú])/).map(t => t.trim()).filter(Boolean);
    const linha = (ic, rot, val, extra = '') => `<div class="dt-linha"><span class="dt-ic" aria-hidden="true">${ic}</span><div><small>${rot}</small><p>${val}</p>${extra}</div></div>`;
    const longo = (a.descricao || '').length > 260;
    s.innerHTML = `<article class="detalhe dt2" role="dialog" aria-modal="true" aria-labelledby="dt">
      <header class="dt-topo">${blocoLogo(logoDe(a.estande, ctx.dados.mapa), 'dt-logo') || ''}
        <div class="dt-tit"><div class="marca">${esc(a.marca)}</div><h2 id="dt">${esc(a.titulo)}</h2></div>
        <button type="button" class="fechar" aria-label="Fechar">×</button></header>
      <div class="acoes" role="group" aria-label="Status">
        ${[['feito', '✓ Feito'], ['quero', '+ Quero'], ['pular', 'Pular']].map(([k, n]) => `<button type="button" data-st="${k}" aria-pressed="${st === k}">${n}</button>`).join('')}</div>
      <section class="dt-brinde ${brinde ? '' : 'sem'}"><h3>${IC.brinde}Brinde</h3>
        ${brinde ? `<ul>${itensBrinde.map(t => `<li>${esc(t)}</li>`).join('')}</ul><p class="fonte">${fonteBrinde}</p>` : '<p>O site não informa brinde.</p>'}</section>
      <section class="dt-info">
        ${linha(IC.onde, 'Onde', esc(local(a, ctx.dados.mapa)), a.x !== undefined ? '<div class="lado"><button type="button" class="comochegar">Como chegar</button><button type="button" class="vermapa">Ver no mapa</button></div>' : '')}
        ${linha(IC.quando, 'Quando', `${dias}${a.janela ? `, das ${a.janela.ini} às ${a.janela.fim}` : ''}`)}
        ${a.extra ? linha(IC.agenda, 'Como participar', md(a.comoParticipar)) : linha(IC.agenda, 'Agendamento', `${ag}${a.senha ? '. Senhas em horários fixos.' : ''}${(x => x ? `<span class="abre"><b>Agendamento do estande abre:</b> ${esc(x.abre)}</span>` : '')((ctx.dados.dicas?.agendamentos || []).find(x => x.estande === a.estande && x.abre))}`)}
        ${a.restricoes && !/^nenhuma\.?$/i.test(a.restricoes) ? linha(IC.alerta, 'Restrições', md(a.restricoes)) : ''}
      </section>
      ${blocoGrupo(a, ctx.dados.dicas, ctx.dados.ativacoes)}
      ${a.extra ? '' : `<section class="bloco"><h3>Como participar</h3><p>${md(a.comoParticipar)}</p></section>`}
      ${a.descricao ? (longo ? `<details class="bloco dt-mais"><summary><h3>O que é</h3><span>Ler tudo</span></summary><p>${md(a.descricao)}</p></details>` : `<section class="bloco"><h3>O que é</h3><p>${md(a.descricao)}</p></section>`) : ''}
      ${a.regras ? `<section class="bloco"><h3>Regras da Guilda</h3><p>${md(a.regras)}</p></section>` : ''}
      <section class="bloco"><h3>Sua nota</h3><textarea id="nota" placeholder="Ex.: fila de 20 min, pegou o pin azul">${esc(est.notas[slug] || '')}</textarea></section>
      <p class="aviso">Site da CCXP e relatos dos grupos. As marcas podem mudar brindes e horários durante o evento.</p>
    </article>`;
    s.querySelector('.fechar').onclick = fecharDetalhe;
    s.querySelectorAll('[data-st]').forEach(b => b.onclick = () => {
      const novo = ctx.store.get().status[slug] === b.dataset.st ? null : b.dataset.st;
      if (novo === 'feito') ctx.marcarFeito(slug, true); else ctx.store.setStatus(slug, novo); desenhar(); ctx.placar(); ctx.redesenhar?.();
      if (novo === 'feito') ctx.toast(a.brinde ? `Feito. Brinde: ${a.brinde}` : 'Feito.');
    });
    const nota = s.querySelector('#nota'); let h; nota.oninput = () => { clearTimeout(h); h = setTimeout(() => ctx.store.setNota(slug, nota.value.trim()), 300); };
    const vm = s.querySelector('.vermapa'); if (vm) vm.onclick = () => { fecharDetalhe(); ctx.irMapa(slug); };
    const cc = s.querySelector('.comochegar'); if (cc) cc.onclick = () => { fecharDetalhe(); ctx.irPara = slug; if (location.hash === '#mapa') ctx.rerender(); else location.hash = '#mapa'; };
  };
  s.hidden = false; desenhar();
  s.onclick = e => { if (e.target === s) fecharDetalhe(); };
  s.querySelector('.fechar').focus();
  ctx.redesenhar = () => { if (location.hash === '#mapa') return ctx.redesenharMapa?.(); if (location.hash === '#caca' || location.hash === '#hoje' || location.hash === '') { const y = scrollY; ctx.rerender(); scrollTo(0, y); } };
}

document.addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet().hidden) fecharDetalhe(); });
