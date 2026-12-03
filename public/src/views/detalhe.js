import { esc, md, local, logoDe, blocoLogo } from '../util.js';
import { brindeNoEstande } from '../montar.js';
import { NOME_DIA } from '../tempo.js';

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
    s.innerHTML = `<article class="detalhe" role="dialog" aria-modal="true" aria-labelledby="dt">
      <button type="button" class="fechar" aria-label="Fechar">×</button>
      ${blocoLogo(logoDe(a.estande, ctx.dados.mapa))}
      <div class="marca">${esc(a.marca)}</div><h2 id="dt">${esc(a.titulo)}</h2>
      <div class="bloco"><h3>Brinde</h3>${a.brinde ? `<p class="gift">${esc(a.brinde)}</p>${a.extra ? `<p class="fonte">Não está no site oficial. Fonte: ${a.fonte.url ? `<a href="${esc(a.fonte.url)}" target="_blank" rel="noopener">${esc(a.fonte.rotulo)}</a>` : esc(a.fonte.rotulo)}.</p>` : `<p class="fonte">No site: “${esc(a.brinde_fonte)}”</p>`}` : (r => r ? `<p class="gift">${esc(r)}</p><p class="fonte">Relato dos grupos de WhatsApp, não oficial.</p>` : '<p>O site não informa brinde.</p>')(brindeNoEstande(a, ctx.dados.dicas, ctx.dados.ativacoes))}</div>
      <div class="acoes" role="group" aria-label="Status">
        ${[['feito', 'Feito'], ['quero', 'Quero'], ['pular', 'Pular']].map(([k, n]) => `<button type="button" data-st="${k}" aria-pressed="${st === k}">${n}</button>`).join('')}</div>
      <div class="bloco"><h3>Onde</h3><p>${esc(local(a, ctx.dados.mapa))}</p>${a.x !== undefined ? '<div class="lado"><button type="button" class="comochegar">Como chegar</button><button type="button" class="vermapa">Ver no mapa</button></div>' : ''}</div>
      <div class="bloco"><h3>Quando</h3><p>${dias}${a.janela ? `, das ${a.janela.ini} às ${a.janela.fim}` : ''}</p></div>
      <div class="bloco"><h3>Agendamento</h3><p>${a.extra ? 'Veja em Como participar' : ag}${a.senha ? '. Distribuição de senhas em horários fixos.' : ''}</p></div>
      ${blocoGrupo(a, ctx.dados.dicas, ctx.dados.ativacoes)}
      <div class="bloco"><h3>O que é</h3><p>${md(a.descricao)}</p></div>
      <div class="bloco"><h3>Como participar</h3><p>${md(a.comoParticipar)}</p></div>
      ${a.restricoes && !/^nenhuma\.?$/i.test(a.restricoes) ? `<div class="bloco"><h3>Restrições</h3><p>${md(a.restricoes)}</p></div>` : ''}
      ${a.regras ? `<div class="bloco"><h3>Regras da Guilda</h3><p>${md(a.regras)}</p></div>` : ''}
      <div class="bloco"><h3>Sua nota</h3><textarea id="nota" placeholder="Ex.: fila de 20 min, pegou o pin azul">${esc(est.notas[slug] || '')}</textarea></div>
      <p class="aviso">Informações do site da CCXP em 02/12. As marcas podem mudar brindes e horários durante o evento.</p>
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
