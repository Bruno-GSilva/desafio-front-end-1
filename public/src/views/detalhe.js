import { esc, md, local, logoDe, blocoLogo } from '../util.js';
import { dicasDaAtivacao, fotosDaAtivacao } from '../montar.js';
import { semPrefixo } from '../dicas.js';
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

const TIPO = { brinde: 'Como ganhar', fila: 'Fila', macete: 'Dica', agendamento: 'Agendamento' };
// O que os grupos da CCXP no WhatsApp e o guia da Jovvi falaram desta ativação (data/dicas.json). Não oficial.
function blocoGrupo(lista, ...nomes) {
  if (!lista.length) return '';
  const guia = lista.some(x => x.origem);
  return `<section class="dt-dicas"><h3>Dicas dos grupos</h3><ul>${lista.map(x => `<li><span class="dc-tipo ${x.tipo}">${TIPO[x.tipo] || 'Dica'}</span><p>${esc(semPrefixo(x.texto, ...nomes))}${x.compra ? ' <i>Na compra.</i>' : ''}</p></li>`).join('')}</ul>
    <p class="fonte">Relatos de participantes${guia ? ' e do guia Jovvi' : ''}, não oficiais.</p></section>`;
}

export function fecharDetalhe() { const s = sheet(); s.hidden = true; s.innerHTML = ''; }

export function abrirDetalhe(slug, ctx) {
  const a = ctx.dados.porSlug[slug]; if (!a) return;
  const s = sheet();
  const desenhar = () => {
    const est = ctx.store.get(), st = est.status[slug];
    const dias = a.dias.length === 4 ? 'Todos os dias (3 a 6/12)' : a.dias.length ? a.dias.map(d => NOME_DIA[d]).join(', ') : 'Fora dos dias abertos ao público';
    const onde = /app/i.test(a.agendamentoSite || '') ? 'pelo app da marca' : 'pelo site da marca';
    const ag = { nao: 'Não precisa: fila por ordem de chegada', app: `Só com agendamento, ${onde}`, misto: `Agendamento ${onde} ou fila no local` }[a.agendamento];
    const agEst = (ctx.dados.dicas?.agendamentos || []).find(x => x.estande === a.estande && !a.extra);
    const doGrupo = dicasDaAtivacao(a, ctx.dados.dicas, ctx.dados.ativacoes);
    const fotos = fotosDaAtivacao(a, ctx.dados.dicas, ctx.dados.ativacoes);
    // brinde: o do site (ou da fonte do extra) e, sem ele, os resumos (curto) do que os grupos relataram
    const brGrupo = doGrupo.filter(x => x.tipo === 'brinde');
    const itensBrinde = a.brinde ? [a.brinde] : brGrupo.map(x => x.curto || x.texto);
    const brinde = itensBrinde.length > 0;
    const fonteBrinde = a.brinde ? (a.extra ? `${a.fonte.url ? `<a href="${esc(a.fonte.url)}" target="_blank" rel="noopener">${esc(a.fonte.rotulo)}</a>` : esc(a.fonte.rotulo)}` : 'Site oficial da CCXP') : 'Relato dos grupos de WhatsApp, não oficial';
    const linha = (ic, rot, val, extra = '') => `<div class="dt-linha"><span class="dt-ic" aria-hidden="true">${ic}</span><div><small>${rot}</small><p>${val}</p>${extra}</div></div>`;
    const longo = (a.descricao || '').length > 260;
    s.innerHTML = `<article class="detalhe dt2" role="dialog" aria-modal="true" aria-labelledby="dt">
      <header class="dt-topo">${blocoLogo(logoDe(a.estande, ctx.dados.mapa), 'dt-logo') || ''}
        <div class="dt-tit"><div class="marca">${esc(a.marca)}</div><h2 id="dt">${esc(a.titulo)}</h2></div>
        <button type="button" class="fechar" aria-label="Fechar">×</button></header>
      <div class="acoes" role="group" aria-label="Status">
        ${[['feito', '✓ Feito'], ['quero', '+ Quero'], ['pular', 'Pular']].map(([k, n]) => `<button type="button" data-st="${k}" aria-pressed="${st === k}">${n}</button>`).join('')}</div>
      <section class="dt-brinde ${brinde || fotos.length ? '' : 'sem'}"><h3>${IC.brinde}Brinde</h3>
        ${brinde ? `<ul>${itensBrinde.map(t => `<li>${esc(t)}</li>`).join('')}</ul><p class="fonte">${fonteBrinde}</p>` : (fotos.length ? '' : '<p>O site não informa brinde.</p>')}
        ${fotos.length ? `<div class="dt-fotos">${fotos.map(f => `<figure><a href="${esc(f.url)}" target="_blank" rel="noopener"><img src="${esc(f.url)}" alt="${esc(f.nome)}" loading="lazy"></a><figcaption>${esc(f.nome)}</figcaption></figure>`).join('')}</div><p class="fonte">Fotos: <a href="https://cacadoresdebrindes.marcosjunior.dev" target="_blank" rel="noopener">guia Caçadores de Brindes</a>, enviadas por participantes.</p>` : ''}</section>
      <section class="dt-info">
        ${linha(IC.onde, 'Onde', esc(local(a, ctx.dados.mapa)), a.x !== undefined ? '<div class="lado"><button type="button" class="comochegar">Como chegar</button><button type="button" class="vermapa">Ver no mapa</button></div>' : '')}
        ${linha(IC.quando, 'Quando', `${dias}${a.janela ? `, das ${a.janela.ini} às ${a.janela.fim}` : ''}`)}
        ${a.extra ? linha(IC.agenda, 'Como participar', md(a.comoParticipar)) : linha(IC.agenda, 'Agendamento', `${a.agendamento === 'nao' && agEst ? 'Esta não pede agendamento: fila por ordem de chegada' : ag}${a.senha ? '. Senhas em horários fixos.' : ''}`,
          agEst ? `<ul class="ag-fatos">${agEst.abre ? `<li><b>${a.agendamento === 'nao' ? 'Outras do estande abrem' : 'Abre'}:</b> ${esc(agEst.abre)}${agEst.abre_fonte ? ` <span class="de">(${esc(agEst.abre_fonte)})</span>` : ''}</li>` : ''}${agEst.obs && a.agendamento !== 'nao' ? `<li>${esc(agEst.obs)}</li>` : ''}</ul>${agEst.url && a.agendamento !== 'nao' ? `<a class="bt-hq" href="${esc(agEst.url)}" target="_blank" rel="noopener">Agendar no site da marca</a>` : ''}` : '')}
        ${a.restricoes && !/^nenhuma\.?$/i.test(a.restricoes) ? linha(IC.alerta, 'Restrições', md(a.restricoes)) : ''}
      </section>
      ${blocoGrupo(doGrupo.filter(x => !(a.extra && (a.comoParticipar || '').includes(x.texto.slice(0, 40)))), a.marca, a.titulo)}
      ${a.extra ? '' : `<section class="bloco"><h3>Como participar</h3><p>${md(a.comoParticipar)}</p></section>`}
      ${a.descricao && !a.slug.startsWith('grupo-') ? (longo ? `<details class="bloco dt-mais"><summary><h3>O que é</h3><span>Ler tudo</span></summary><p>${md(a.descricao)}</p></details>` : `<section class="bloco"><h3>O que é</h3><p>${md(a.descricao)}</p></section>`) : ''}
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
