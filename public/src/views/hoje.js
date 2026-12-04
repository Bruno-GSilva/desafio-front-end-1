import { infoPalco, filaPadrao } from '../sessoes.js';
import { planejarDia } from '../roteiro.js';
import { DIAS_BRUNO, NOME_DIA, emSP, minutos } from '../tempo.js';
import { esc, local, tituloCurto, logoDe, blocoLogo } from '../util.js';
import { dicasPorMarca, semPrefixo } from '../dicas.js';
import { duracaoDe, filaEstimada, duracaoTexto, sugerirPrioridade, ordemLista } from '../montar.js';
import { acontecendoAgora, ics, marvel, destaquesDoDia } from '../guia.js';

export const seletorDia = (dia, attr = 'data-dia') => `<div class="seg" role="group" aria-label="Dia">${DIAS_BRUNO.map(d =>
  `<button type="button" ${attr}="${d}" aria-pressed="${d === dia}">${NOME_DIA[d]}</button>`).join('')}</div>`;

export function baixarLembrete(ev) {
  const url = URL.createObjectURL(new Blob([ics(ev)], { type: 'text/calendar' }));
  const a = document.createElement('a'); a.href = url; a.download = 'ccxp26-lembrete.ics'; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
const nomePalco = p => infoPalco(p.palco).nome;

const ic = (d, cls = '') => `<svg class="ico${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICO = {
  banheiro: '<circle cx="7" cy="4" r="2"/><path d="M5 22v-7H3l2-7h4l2 7H9v7"/><circle cx="17" cy="4" r="2"/><path d="M15 22v-8h-1V9a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v5h-1v8"/>',
  agua: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
  comida: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  brinde: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C10 3 11.5 5.5 12 8c.5-2.5 2-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
  pino: '<path d="M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  agenda: '<path d="M8 2v4M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/><path d="m9 16 2 2 4-4"/>',
  escudo: '<path d="M20 13c0 5-3.5 7.5-7.7 9a1 1 0 0 1-.6 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.2 1.2 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1z"/>',
  ideia: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
  seta: '<path d="m9 18 6-6-6-6"/>', mapa: '<path d="M14.1 5.6a2 2 0 0 0 1.8 0l3.7-1.9a1 1 0 0 1 1.4.9v12.8a1 1 0 0 1-.6.9l-4.5 2.3a2 2 0 0 1-1.8 0l-4.2-2.1a2 2 0 0 0-1.8 0l-3.7 1.9A1 1 0 0 1 3 19.4V6.6a1 1 0 0 1 .6-.9l4.5-2.3a2 2 0 0 1 1.8 0z"/><path d="M15 5.8v15M9 3.2v15"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
};
export const ICONE_CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

// O roteiro do dia, compartilhado com o mapa (mesma ordem, mesmos números).
// Onde a pessoa está: o último ponto marcado (check num estande ou "Estou aqui" no mapa) nas últimas 12 h.
export function origemAtual(ctx) {
  const p = ctx.store.get().posicao;
  return p && Date.now() - p.t < 12 * 3600e3 ? p : null;
}

// Quantas ativações do dia a pessoa marcou como "Quero" (ainda não feitas).
export function queroDoDia(ctx) {
  const st = ctx.store.get().status;
  return ctx.dados.ativacoes.filter(a => a.dias.includes(ctx.dia) && st[a.slug] === 'quero').length;
}
// Rota "minhas" (só as marcadas como Quero) é o padrão quando há alguma marcada; "todas" se a pessoa escolher.
export const rotaSoQuero = (ctx) => ctx.store.get().prefs?.rota !== 'todas' && queroDoDia(ctx) > 0;

export function roteiroDoDia(ctx) {
  const est = ctx.store.get();
  const prioridade = ctx.dia === '03' && est.prefs?.marvel ? new Set(marvel(ctx.dados.ativacoes, ctx.dados.palcos).ativacoes.map(a => a.slug)) : null;
  return planejarDia({ dia: ctx.dia, agora: new Date(), ativacoes: ctx.dados.ativacoes, palcos: ctx.dados.palcos, estado: est, mapa: ctx.dados.mapa, origem: origemAtual(ctx), prioridade, soQuero: rotaSoQuero(ctx), duracao: duracaoDe(est.filas || {}, ctx.dados.dicas), sugestao: a => sugerirPrioridade(a, est.filas || {}, ctx.dados.dicas),
    posicao: rotaSoQuero(ctx) ? (m => a => m.has(a.slug) ? m.get(a.slug) : -1)(new Map(ordemLista(ctx.dados.ativacoes, est, ctx.dados.dicas).map((a, i) => [a.slug, i]))) : null });
}

// Quinta é Marvel Day: painéis da Marvel no Palco Omelete, ativações dos filmes e os lugares da Marvel.
function cartaoMarvel(ctx) {
  const m = marvel(ctx.dados.ativacoes, ctx.dados.palcos), est = ctx.store.get();
  const n = m.paineis.length + m.ativacoes.length;
  return `<div class="tile l2 painel-aberto marvel-aberto" id="painel-marvel"><h3>Quinta é Marvel Day · ${n} itens</h3>
    <p>Dia inteiro dedicado à Marvel, com o painel de Vingadores: Doutor Destino e programação nos palcos Thunder, Blast e Omelete. Os outros estandes funcionam normalmente.</p>
    ${m.paineis.length ? `<h4 class="grupo-t">Painéis e sessões</h4><div class="itens-hq">${m.paineis.map(p => `<div class="item-hq"><div class="ih-txt"><b>${esc(p.titulo)}</b><small>${esc(infoPalco(p.palco).nome)} · ${p.ini}</small></div><button type="button" class="bt-hq${est.estrelas[p.id] ? ' on' : ''}" data-estrela="${p.id}" aria-pressed="${!!est.estrelas[p.id]}">${est.estrelas[p.id] ? '★ Marcado' : '☆ Quero ver'}</button></div>`).join('')}</div>` : ''}
    ${m.ativacoes.length ? `<h4 class="grupo-t">Ativações</h4><div class="itens-hq">${m.ativacoes.map(a => `<div class="item-hq"><div class="ih-txt"><b>${esc(a.marca)}: ${esc(tituloCurto(a))}</b><small>${esc(local(a, ctx.dados.mapa))}</small></div><button type="button" class="bt-hq" data-slug="${esc(a.slug)}">Ver</button></div>`).join('')}</div>` : ''}
    ${m.lugares.length ? `<h4 class="grupo-t">Lugares</h4><div class="itens-hq">${m.lugares.map(l => `<div class="item-hq"><div class="ih-txt"><b>${esc(l.nome)}</b><small>Estande ${l.id.replace('pino-', '')}</small></div><button type="button" class="bt-hq" data-ponto="${l.id}">Como chegar</button></div>`).join('')}</div>` : ''}
    <label class="alternar"><input type="checkbox" data-pref-marvel ${est.prefs?.marvel ? 'checked' : ''}> Começar a rota de quinta pelas ativações da Marvel</label></div>`;
}

function cartaoDestaques(ctx) {
  const ds = destaquesDoDia(ctx.dia, ctx.dados.palcos); if (!ds.length) return '';
  const est = ctx.store.get();
  return ds.map(d => `<div class="destaque"><h3>${esc(d.nome)} no Palco Thunder, às ${d.ini}</h3><p>${esc(d.sub)}. Termina por volta das ${d.fim}.</p>
    <div class="itens"><div class="it"><span>Fila do Thunder costuma pedir chegar cedo<small>Marque para o app reservar o tempo de fila na rota</small></span>
    <button type="button" data-estrela="${d.sessao}" aria-pressed="${!!est.estrelas[d.sessao]}">${est.estrelas[d.sessao] ? '★ Marcado' : '☆ Quero ver'}</button></div>
    <div class="it"><span>Ver no mapa</span><button type="button" data-ponto="${d.ponto}">Como chegar</button></div></div></div>`).join('');
}

function falta(item, agoraSP, dia) {
  if (!agoraSP || agoraSP.dia !== dia) return '';
  const now = minutos(agoraSP.hora), ini = minutos(item.ini), fim = minutos(item.fim);
  if (now < ini) return `começa em ${duracaoTexto(ini - now)}`;
  if (now < fim) return `termina em ${duracaoTexto(fim - now)}`;
  return '';
}

// Dicas dos grupos de WhatsApp (data/dicas.json), organizadas por estande/marca, recolhidas por padrão.
const ROTULO = { agendamento: 'Agendamento', brinde: 'Brinde', fila: 'Fila', macete: 'Dica' };
const semAcento = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const iniciaisDe = m => String(m).split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
function cartaoGrupo(dados) {
  const d = dados.dicas; if (!d) return '';
  const { grupos, gerais } = dicasPorMarca(d, dados.mapa);
  const item = (x, marca) => `<li><span class="dc-tipo ${x.tipo}">${ROTULO[x.tipo]}</span> ${esc(semPrefixo(x.texto, marca))}${x.compra ? ' <i>Na compra.</i>' : ''}${x.origem ? ' <span class="de">(guia Jovvi)</span>' : ''}</li>`;
  const linha = g => `<details class="dc" data-busca="${esc(semAcento(g.marca + ' ' + g.itens.map(x => x.texto).join(' ')))}">
      <summary>${(typeof g.estande === 'number' && blocoLogo(logoDe(g.estande, dados.mapa), 'dc-logo')) || `<span class="dc-logo vazio" aria-hidden="true">${esc(iniciaisDe(g.marca))}</span>`}
        <span class="dc-t"><b>${esc(g.marca)}</b><span class="dc-sub"><small>${g.estande != null ? `Estande ${g.estande}` : 'Sem estande fixo'}</small>${g.agendamentos.some(a => a.url) ? '<span class="tag ag">Agendar</span>' : ''}${g.brinde ? '<span class="tag gratis">Brinde</span>' : ''}${g.fila ? '<span class="tag">Fila</span>' : ''}</span></span></summary>
      <div class="dc-corpo">${g.agendamentos.map(a => `<div class="ag-item"><div class="ih-txt">${a.abre ? `<p class="abre"><b>Abre:</b> ${esc(a.abre)}${a.abre_fonte ? ` <i class="de">(${esc(a.abre_fonte)})</i>` : ''}</p>` : ''}${a.obs ? `<small>${esc(a.obs)}</small>` : '<small>Agendamento</small>'}</div>${a.url ? `<a class="bt-hq" href="${esc(a.url)}" target="_blank" rel="noopener">Agendar</a>` : ''}</div>`).join('')}
        ${g.itens.length ? `<ul class="dc-itens">${g.itens.map(x => item(x, g.marca)).join('')}</ul>` : ''}</div></details>`;
  return `<div class="tile l2 painel-aberto grupo-dicas" id="painel-dicas"><h3>Dicas por estande</h3>
    ${(h => h.length ? `<div class="horarios"><h4>Quando abre o agendamento <small>(relatos dos grupos, salvo indicação)</small></h4><ul>${h.map(a => `<li><b>${esc(a.marca.replace(/\s*\(.*$/, ''))}</b><span>${esc(a.abre)}${a.abre_fonte ? ` <i class="de">(${esc(a.abre_fonte)})</i>` : ''}</span></li>`).join('')}</ul></div>` : '')(d.agendamentos.filter(a => a.abre))}
    <input class="busca-dicas" type="search" placeholder="Buscar marca ou brinde" aria-label="Buscar nas dicas" autocomplete="off">
    <div class="dc-lista">${grupos.map(linha).join('')}<p class="vazio dc-nada" hidden>Nada com esse nome.</p></div>
    ${gerais.length ? `<details class="dc geral"><summary><span class="dc-logo vazio" aria-hidden="true">!</span><span class="dc-t"><b>Dicas gerais do evento</b><span class="dc-sub"><small>Credencial, revista, filas<span class="sep">·</span>${gerais.length}</small></span></span></summary>
      <div class="dc-corpo"><ul class="dc-itens">${gerais.map(x => item(x, '')).join('')}</ul></div></details>` : ''}
    <p class="aviso">Relatos de participantes nos grupos da CCXP (${esc(d.atualizado)}), não oficiais.${d.origens?.jovvi ? ` Os marcados (guia Jovvi) vêm do ${esc(d.origens.jovvi)}` : ''}</p></div>`;
}
// o mesmo brinde da mesma marca (ex.: a Guilda em vários horários) aparece uma vez, com a contagem
const agrupar = l => { const m = new Map(); for (const a of l) { const t = `${a.marca}: ${a.brinde}`; m.set(t, (m.get(t) || 0) + 1); } return [...m]; };
// Depois do domingo: resumo do que foi feito, no lugar da próxima parada.
function fimEvento(dados, estado) {
  const feitas = dados.ativacoes.filter(a => estado.status[a.slug] === 'feito'), brindes = feitas.filter(a => a.brinde);
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  return `<div class="proxima fim-evento"><div class="rot">A CCXP26 acabou</div>
    <div class="nome">${feitas.length ? `Você fez ${plural(feitas.length, 'ativação', 'ativações')} e pegou ${plural(brindes.length, 'brinde', 'brindes')}` : 'Nenhuma ativação marcada como feita'}</div>
    ${brindes.length ? `<ul class="brindes-fim">${agrupar(brindes).map(([t, n]) => `<li>${esc(t)}${n > 1 ? ` <b>(${n}x)</b>` : ''}</li>`).join('')}</ul>` : ''}
    <p class="obs">O progresso continua salvo neste celular. Até a CCXP27!</p></div>`;
}

export function render(root, ctx) {
  const { dados, store } = ctx;
  const estado = store.get();
  const agoraSP = emSP(new Date());
  const itens = roteiroDoDia(ctx);
  const antesDoEvento = agoraSP.data < '2026-12-03';
  const depois = agoraSP.data > '2026-12-06' || (agoraSP.data === '2026-12-06' && agoraSP.hora >= '20:00');
  const agendar = dados.ativacoes.filter(a => a.agendamento !== 'nao' && a.dias.some(d => DIAS_BRUNO.includes(d)) && estado.status[a.slug] !== 'feito');
  const prox = itens.find(i => i.tipo === 'ativacao');
  const agoraL = acontecendoAgora({ agora: new Date(), ativacoes: dados.ativacoes, palcos: dados.palcos, estado });
  let n = 0;

  const parada = i => {
    if (i.tipo === 'ativacao') {
      const a = i.ref; n++;
      const f = i.janela ? falta(i, agoraSP, ctx.dia) : '';
      const quando = i.janela ? `<b>${i.ini}–${i.fim}</b>${f ? ` · ${f}` : ''}` : i.foraDoHorario ? 'Depois do horário' : `<b>~${i.ini}</b>`;
      const fila = filaEstimada(a, ctx.store.get().filas || {}, dados.dicas);
      return `<li class="parada${i.janela ? ' fixo' : ''}${i.foraDoHorario ? ' fora' : ''}"><span class="n">${n}</span>
        <button type="button" class="abrir" data-slug="${esc(a.slug)}"><div class="hora">${quando}</div>
          <div class="t">${esc(a.marca)}: ${esc(tituloCurto(a))}</div>
          <div class="onde">${esc(local(a, dados.mapa))}</div>
          ${a.brinde ? `<div class="gift">${ic(ICO.brinde)}${esc(a.brinde)}</div>` : ''}
          ${(() => { const e = ctx.store.get(), pr = e.prioridades?.[a.slug]; return pr && pr !== 'media' ? `<div class="etqs"><span class="etq prio-${pr}">Prioridade ${pr === 'alta' ? 'alta' : 'baixa'}</span></div>` : ''; })()}
          ${fila >= 60 || a.agendamento !== 'nao' || i.conflito || i.janela ? `<div class="etqs">${i.janela ? '<span class="etq fixo">Horário fixo</span>' : ''}${fila >= 60 ? `<span class="etq fila">Fila ~${duracaoTexto(fila)}: vá cedo</span>` : ''}${a.agendamento !== 'nao' ? '<span class="etq ag">Agendamento no app</span>' : ''}${i.conflito ? '<span class="etq conf">Bate com outro horário</span>' : ''}</div>` : ''}</button>
        <button type="button" class="check" data-feito="${esc(a.slug)}" aria-pressed="false" aria-label="Marcar ${esc(a.marca)} como feito">${ICONE_CHECK}</button></li>`;
    }
    const p = i.ref, palco = infoPalco(p.palco).nome;
    if (i.tipo === 'painel') return `<li class="parada painel"><span class="n">★</span>
        <button type="button" class="abrir" data-palco="${p.id}"><div class="hora"><b>${i.ini}</b> fila · painel às ${p.ini}</div>
        <div class="t">${esc(p.titulo)}</div><div class="onde">${palco}, termina por volta das ${p.fim}</div>
        ${i.conflito ? '<div class="etqs"><span class="etq conf">Bate com outro horário</span></div>' : ''}</button><span></span></li>`;
    return `<li class="parada lembrete"><span class="n">☆</span>
        <button type="button" class="abrir" data-palco="${p.id}"><div class="hora">${p.ini}, se der tempo</div><div class="t">${esc(p.titulo)}</div><div class="onde">${palco}</div></button><span></span></li>`;
  };

  const nq = queroDoDia(ctx), aberto = ctx.hojeAberto;
  const cabe = itens.filter(x => !x.foraDoHorario), fora = itens.filter(x => x.foraDoHorario);
  const ehMarvel = ctx.dia === '03';
  const conta = ehMarvel ? (() => { const m = marvel(dados.ativacoes, dados.palcos); return m.paineis.length + m.ativacoes.length; })() : 0;
  root.innerHTML = `<section data-view="hoje" class="bento">
    <div class="dias-bento l2" role="group" aria-label="Dia">${DIAS_BRUNO.map(d => `<button type="button" data-dia="${d}" aria-pressed="${d === ctx.dia}"><small>${NOME_DIA[d].split(' ')[0]}</small><b>${NOME_DIA[d].split(' ')[1]}</b></button>`).join('')}</div>
    ${agoraL.length ? `<div class="tile l2 agora-bloco"><h3>Acontecendo agora</h3>${agoraL.map((i, k) => {
      const nome = i.tipo === 'painel' ? `${i.ref.titulo} (${nomePalco(i.ref)})` : `${i.ref.marca}: ${tituloCurto(i.ref)}`;
      return `<div class="ag"><div class="quando">${i.estado === 'agora' ? `Agora, termina em ${duracaoTexto(i.minutos)}` : `Começa em ${duracaoTexto(i.minutos)}`}</div>
        <div class="t">${esc(nome)}</div><div class="bts"><button type="button" data-ag-ir="${k}">Como chegar</button><button type="button" data-lembrar="${k}">Lembrar</button></div></div>`; }).join('')}</div>` : ''}
    ${antesDoEvento && agendar.length ? `<div class="tile l2 antes"><h3>Agende antes de ir</h3><p>Estas pedem horário marcado no site ou app da marca.</p>
      <ul>${agendar.map(a => `<li><a href="#" data-slug="${esc(a.slug)}">${esc(a.marca)}: ${esc(tituloCurto(a))}</a>${a.agendamento === 'misto' ? ' (ou fila no local)' : ''}</li>`).join('')}</ul></div>` : ''}
    ${depois ? `<div class="l2">${fimEvento(dados, estado)}</div>` : prox ? `<div class="tile l2 proxima"><div class="rot">${agoraSP.dia === ctx.dia ? 'Próxima parada' : `Primeira parada, ${NOME_DIA[ctx.dia]}`}</div>
      <div class="nome">${esc(prox.ref.marca)}: ${esc(tituloCurto(prox.ref))}</div><div class="onde">${ic(ICO.pino)}${esc(local(prox.ref, dados.mapa))}</div>
      ${prox.ref.brinde ? `<div class="gift">${ic(ICO.brinde)}${esc(prox.ref.brinde)}</div>` : ''}
      <button type="button" class="principal" data-feito="${esc(prox.ref.slug)}">${ICONE_CHECK}Já fiz</button>
      <div class="acoes2"><button type="button" data-slug="${esc(prox.ref.slug)}">${ic(ICO.info)}Como participar</button>
        ${prox.ref.x !== undefined ? `<button type="button" data-rota>${ic(ICO.mapa)}Ver rota</button>` : ''}</div></div>`
      : `<p class="tile l2 vazio">Nada pendente para ${NOME_DIA[ctx.dia]}. Veja outras ativações na aba Caça.</p>`}
    <div class="tile perto-bento" role="group" aria-label="Achar perto de você"><h3>Achar perto</h3><div class="grade-perto">
      ${[['banheiro', 'banheiro', 'Banheiro'], ['hidratacao', 'agua', 'Água'], ['alimentacao', 'comida', 'Comida'], ['brinde', 'brinde', 'Brinde']].map(([k, i, n]) => `<button type="button" data-perto="${k}" class="p-${i}"><span class="bolha">${ic(ICO[i])}</span>${n}</button>`).join('')}</div></div>
    <a class="tile montar-bento" href="#montar"><span class="bolha">${ic(ICO.agenda)}</span><h3>Minha lista</h3><span class="sub2">${nq ? `${nq} na lista<span class="sep">·</span>ordenar` : 'Escolha na Caça com + Lista'}</span>${ic(ICO.seta, 'seta')}</a>
    ${ehMarvel ? `<button type="button" class="tile mini marvel-bento" data-abrir="marvel" aria-expanded="${aberto === 'marvel'}" aria-controls="painel-marvel"><span class="bolha">${ic(ICO.escudo)}</span><h3>Marvel Day</h3><span class="sub2">${conta} itens</span>${ic(ICO.seta, 'seta')}</button>` : ''}
    ${dados.dicas ? `<button type="button" class="tile mini dicas-bento${ehMarvel ? '' : ' l2'}" data-abrir="dicas" aria-expanded="${aberto === 'dicas'}" aria-controls="painel-dicas"><span class="bolha">${ic(ICO.ideia)}</span><h3>Dicas</h3><span class="sub2">Agendamentos, brindes e filas</span>${ic(ICO.seta, 'seta')}</button>` : ''}
    ${aberto === 'marvel' && ehMarvel ? cartaoMarvel(ctx) : ''}${aberto === 'dicas' ? cartaoGrupo(dados) : ''}
    ${cartaoDestaques(ctx) ? `<div class="l2 destaques-bento">${cartaoDestaques(ctx)}</div>` : ''}
    <div class="tile l2 rota-bento">
      <h2 id="rota-titulo">Rota de ${NOME_DIA[ctx.dia]}</h2>
      <div class="ondeestou"><span>${ic(ICO.pino)}Você está ${origemAtual(ctx) ? esc((origemAtual(ctx).nome || '').replace(/^(de|do|de perto de) /, '')) || 'no ponto marcado' : 'na entrada'}</span><button type="button" data-aqui>Mudar</button></div>
      ${nq ? `<div class="seg rota-modo" role="group" aria-label="Quais ativações entram na rota">
        <button type="button" data-rota-modo="minhas" aria-pressed="${rotaSoQuero(ctx)}">Minhas (${nq})</button>
        <button type="button" data-rota-modo="todas" aria-pressed="${!rotaSoQuero(ctx)}">Todas do dia</button></div>`
        : '<p class="sub dica-quero">Quer uma rota só com as suas? Toque em <b>+ Lista</b> nas ativações da aba Caça.</p>'}
      <ol class="rota">${cabe.map(parada).join('')}</ol>
      ${fora.length ? `<details class="fora-rota"><summary>Mais ${fora.length} ${fora.length === 1 ? 'ativação que não cabe' : 'ativações que não cabem'} hoje</summary>
        <p class="sub">Passam do horário do evento se você fizer todas as de cima. Monte a sua em Minha lista.</p><ol class="rota">${fora.map(parada).join('')}</ol></details>` : ''}
      <p class="sub rodape-rota">A rota sai de onde você está, parada mais perto primeiro, com os horários fixos encaixados. Toque no círculo quando terminar uma.</p>
    </div>
  </section>`;

  root.querySelectorAll('[data-dia]').forEach(b => b.onclick = () => { ctx.dia = b.dataset.dia; render(root, ctx); });
  root.querySelectorAll('[data-slug]').forEach(b => b.onclick = e => { e.preventDefault(); ctx.abrirDetalhe(b.dataset.slug); });
  root.querySelectorAll('[data-palco]').forEach(b => b.onclick = () => { ctx.palcoAlvo = b.dataset.palco; location.hash = '#palcos'; });
  root.querySelectorAll('[data-feito]').forEach(b => b.onclick = () => {
    const a = dados.porSlug[b.dataset.feito];
    ctx.marcarFeito(a.slug, true);
    ctx.toast(a.brinde ? `Feito. Brinde: ${a.brinde}` : 'Feito.');
    const y = scrollY; render(root, ctx); scrollTo(0, y);
  });
  root.querySelectorAll('[data-estrela]').forEach(b => b.onclick = () => {
    const id = b.dataset.estrela, p = dados.palcos.find(x => x.id === id), est = store.get().estrelas;
    store.setEstrela(id, est[id] ? null : { modo: 'garantir', filaMin: filaPadrao(p?.palco) });
    const y = scrollY; render(root, ctx); scrollTo(0, y);
  });
  root.querySelectorAll('[data-ponto]').forEach(b => b.onclick = () => { ctx.irParaPonto = b.dataset.ponto; location.hash = '#mapa'; });
  const bd = root.querySelector('.busca-dicas');
  if (bd) bd.oninput = () => { const q = semAcento(bd.value.trim()); let n = 0;
    root.querySelectorAll('.dc-lista .dc').forEach(el => { const v = !q || el.dataset.busca.includes(q); el.hidden = !v; if (v) n++; if (q && v) el.open = true; });
    root.querySelector('.dc-nada').hidden = n > 0; };
  root.querySelectorAll('[data-abrir]').forEach(b => b.onclick = () => { ctx.hojeAberto = ctx.hojeAberto === b.dataset.abrir ? null : b.dataset.abrir; const y = scrollY; render(root, ctx); scrollTo(0, y); });
  root.querySelectorAll('[data-rota-modo]').forEach(b => b.onclick = () => { store.setPref('rota', b.dataset.rotaModo === 'todas' ? 'todas' : null); const y = scrollY; render(root, ctx); scrollTo(0, y); });
  if (ctx.focoRota) { ctx.focoRota = false; requestAnimationFrame(() => root.querySelector('#rota-titulo')?.scrollIntoView({ block: 'start' })); }
  const pm = root.querySelector('[data-pref-marvel]'); if (pm) pm.onchange = () => { store.setPref('marvel', pm.checked || null); const y = scrollY; render(root, ctx); scrollTo(0, y); };
  root.querySelectorAll('[data-perto]').forEach(b => b.onclick = () => { ctx.pertoTipo = b.dataset.perto; location.hash = '#mapa'; });
  root.querySelectorAll('[data-ag-ir]').forEach(b => b.onclick = () => { const i = agoraL[+b.dataset.agIr];
    if (i.tipo === 'ativacao') ctx.irPara = i.ref.slug; else ctx.irParaPonto = infoPalco(i.ref.palco).ponto; location.hash = '#mapa'; });
  root.querySelectorAll('[data-lembrar]').forEach(b => b.onclick = () => { const i = agoraL[+b.dataset.lembrar];
    baixarLembrete(i.tipo === 'painel' ? { titulo: i.ref.titulo, dia: i.ref.dia, ini: i.ref.ini, fim: i.ref.fim, local: nomePalco(i.ref) }
      : { titulo: `${i.ref.marca}: ${tituloCurto(i.ref)}`, dia: i.ref.dias[0], ini: i.ref.janela.ini, fim: i.ref.janela.fim, local: local(i.ref, dados.mapa) }); });
  const aq = root.querySelector('[data-aqui]'); if (aq) aq.onclick = e => { e.preventDefault(); ctx.marcarAqui = true; location.hash = '#mapa'; };
  const vr = root.querySelector('[data-rota]'); if (vr) vr.onclick = () => ctx.irMapa(prox.ref.slug);
}

