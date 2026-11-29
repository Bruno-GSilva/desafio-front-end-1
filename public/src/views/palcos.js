import { esc } from '../util.js';
import { espelhos } from '../guia.js';
import { PALCOS, infoPalco, buscarSessoes, filaPadrao } from '../sessoes.js';
import { NOME_DIA } from '../tempo.js';
import { seletorDia } from './hoje.js';

const DICA = {
  fa: 'Sessões pagas com os convidados trazidos pela CCXP, compradas na Mundo Ticket (Epic Pass dá direito a 1 foto ou 1 autógrafo). O horário abaixo é o primeiro do dia: os próximos vão sendo abertos conforme os anteriores esgotam. Chegue 15 min antes. Convidados de estúdio, como os dos painéis da Amazon e da Paramount, não fazem sessão aqui.',
  creators: 'Encontros gratuitos com criadores e cosplayers. O ingresso é resgatado na Mundo Ticket, um por pedido.',
  valley: 'Autógrafos por ordem de chegada, até acabar o tempo da sessão. Vá direto à mesa indicada.',
  rpg: 'Vagas nas mesas por ordem de chegada.',
};

function linha(p, estrelas, espelho, mostrarPalco) {
  const e = estrelas[p.id], breve = /^Em breve/.test(p.titulo), t = espelho.get(p.id), info = infoPalco(p.palco);
  const extra = [p.mesa && `Mesa ${p.mesa}`, p.mestre && `mestre ${esc(p.mestre)}`, p.preco && `${p.preco} na Mundo Ticket`].filter(Boolean).join(', ');
  const desc = t ? `<div class="d espelho">No site oficial, esse tema também está no <b>${infoPalco(t.palco).nome} às ${t.ini}</b>. Os horários não batem: confira no app oficial onde ficam os convidados antes de pegar fila. <button type="button" class="link" data-alvo="${t.id}">Ver no ${infoPalco(t.palco).curto}</button></div>`
    : p.descricao ? `<div class="d">${esc(p.descricao)}</div>` : '';
  return `<div class="sessao${breve ? ' breve' : ''}" id="s-${p.id}"><div class="hora">${p.ini}${info.paralelo ? '' : `<small>até ~${p.fim}</small>`}</div>
    <div>${mostrarPalco ? `<div class="onde-s">${NOME_DIA[p.dia] || p.dia}, ${esc(info.nome)}</div>` : ''}<div class="t">${esc(p.titulo)}</div>${extra ? `<div class="extra">${extra}</div>` : ''}${desc}</div>
    <button type="button" class="estrela" data-id="${p.id}" aria-pressed="${!!e}" aria-label="Estrela em ${esc(p.titulo)}">${e ? '★' : '☆'}</button>
    ${e ? `<div class="cfg"><div class="modo" role="group" aria-label="Prioridade">
        <button type="button" data-id="${p.id}" data-modo="garantir" aria-pressed="${e.modo === 'garantir'}">Garantir</button>
        <button type="button" data-id="${p.id}" data-modo="se-der" aria-pressed="${e.modo === 'se-der'}">Se der</button></div>
      ${e.modo === 'garantir' ? `<label>Chegar <input type="number" inputmode="numeric" min="0" max="300" step="15" value="${e.filaMin}" data-fila="${p.id}"> min antes</label>` : ''}</div>` : ''}
  </div>`;
}

export function render(root, ctx) {
  if (ctx.palcoAlvo) { const p = ctx.dados.palcos.find(x => x.id === ctx.palcoAlvo); if (p) { ctx.dia = p.dia; ctx.palco = p.palco; ctx.buscaPalco = ''; } }
  if (!PALCOS[ctx.palco]) ctx.palco = 'thunder';
  const estrelas = ctx.store.get().estrelas, espelho = espelhos(ctx.dados.palcos), info = infoPalco(ctx.palco);
  const lista = ctx.dados.palcos.filter(p => p.dia === ctx.dia && p.palco === ctx.palco);
  const comSessao = new Set(ctx.dados.palcos.filter(p => p.dia === ctx.dia).map(p => p.palco));
  root.innerHTML = `<section data-view="palcos">
    <div class="busca"><input id="busca-sessao" type="search" placeholder="Buscar convidado, artista ou painel" value="${esc(ctx.buscaPalco || '')}" aria-label="Buscar na programação" autocomplete="off"></div>
    <div id="resultado-busca"></div>
    <div id="programacao">
    ${seletorDia(ctx.dia)}
    <div class="chips palcos-chips" role="group" aria-label="Palco ou área">${Object.entries(PALCOS).map(([k, v]) =>
      `<button type="button" class="chip" data-palco="${k}" aria-pressed="${ctx.palco === k}"${comSessao.has(k) ? '' : ' disabled'}>${v.curto}</button>`).join('')}</div>
    <div class="cab-palco"><h2>${esc(info.nome)}</h2><button type="button" class="link" data-mapa="${info.ponto}">Como chegar</button></div>
    ${DICA[ctx.palco] ? `<p class="dica-palco">${DICA[ctx.palco]}</p>` : ctx.palco === 'thunder' ? '<p class="sub">Dê estrela no que vocês querem ver. <b>Garantir</b> reserva o tempo de fila no roteiro; <b>Se der</b> só lembra o horário.</p>' : ''}
    <div>${lista.map(p => linha(p, estrelas, espelho, false)).join('') || '<p class="vazio">Nada publicado aqui nesse dia.</p>'}</div>
    </div>
    <p class="aviso">Programação do site da CCXP (atualizada em 29/11). Nos palcos, o fim de cada painel é estimado pelo início do seguinte.</p>
  </section>`;

  const desenharBusca = () => {
    const q = ctx.buscaPalco || '', res = root.querySelector('#resultado-busca'), prog = root.querySelector('#programacao');
    const achados = q.trim().length >= 2 ? buscarSessoes(ctx.dados.palcos, q) : null;
    prog.hidden = !!achados;
    res.innerHTML = !achados ? '' : achados.length
      ? `<p class="sub">${achados.length === 1 ? '1 sessão' : `${achados.length} sessões`} com "${esc(q.trim())}"</p>${achados.slice(0, 60).map(p => linha(p, estrelas, espelho, true)).join('')}`
      : `<p class="vazio">Nada com "${esc(q.trim())}" na programação. Convidados de estúdio às vezes só aparecem na descrição do painel: tente o nome do filme ou da série.</p>`;
    ligar(res);
  };
  const set = (id, v) => { ctx.store.setEstrela(id, v); const y = scrollY; render(root, ctx); scrollTo(0, y); };
  const ligar = (el) => {
    el.querySelectorAll('.estrela').forEach(b => b.onclick = () => {
      const p = ctx.dados.palcos.find(x => x.id === b.dataset.id);
      set(p.id, estrelas[p.id] ? null : { modo: 'garantir', filaMin: filaPadrao(p.palco) });
    });
    el.querySelectorAll('[data-modo]').forEach(b => b.onclick = () => set(b.dataset.id, { ...estrelas[b.dataset.id], modo: b.dataset.modo }));
    el.querySelectorAll('[data-fila]').forEach(i => i.onchange = () => set(i.dataset.fila, { ...estrelas[i.dataset.fila], filaMin: Math.max(0, Math.min(300, +i.value || 0)) }));
    el.querySelectorAll('[data-alvo]').forEach(b => b.onclick = () => { ctx.palcoAlvo = b.dataset.alvo; render(root, ctx); });
  };
  ligar(root.querySelector('#programacao'));
  desenharBusca();
  const campo = root.querySelector('#busca-sessao');
  campo.oninput = () => { ctx.buscaPalco = campo.value; desenharBusca(); };
  root.querySelectorAll('[data-dia]').forEach(b => b.onclick = () => { ctx.dia = b.dataset.dia; ctx.palcoAlvo = null; render(root, ctx); });
  root.querySelectorAll('[data-palco]').forEach(b => b.onclick = () => { ctx.palco = b.dataset.palco; ctx.palcoAlvo = null; render(root, ctx); });
  root.querySelector('[data-mapa]').onclick = (e) => { ctx.irParaPonto = e.currentTarget.dataset.mapa; location.hash = '#mapa'; };
  const chip = root.querySelector('.palcos-chips [aria-pressed=true]');
  chip?.scrollIntoView({ inline: 'center', block: 'nearest' });
  if (ctx.palcoAlvo) { root.querySelector('#s-' + CSS.escape(ctx.palcoAlvo))?.scrollIntoView({ block: 'center' }); ctx.palcoAlvo = null; }
}
