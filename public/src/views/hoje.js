import { infoPalco, filaPadrao } from '../sessoes.js';
import { planejarDia } from '../roteiro.js';
import { DIAS_BRUNO, NOME_DIA, emSP, minutos } from '../tempo.js';
import { esc, local, tituloCurto } from '../util.js';
import { duracaoDe, filaEstimada, duracaoTexto } from '../montar.js';
import { acontecendoAgora, ics, marvel, destaquesDoDia } from '../guia.js';

export const seletorDia = (dia, attr = 'data-dia') => `<div class="seg" role="group" aria-label="Dia">${DIAS_BRUNO.map(d =>
  `<button type="button" ${attr}="${d}" aria-pressed="${d === dia}">${NOME_DIA[d]}</button>`).join('')}</div>`;

export function baixarLembrete(ev) {
  const url = URL.createObjectURL(new Blob([ics(ev)], { type: 'text/calendar' }));
  const a = document.createElement('a'); a.href = url; a.download = 'ccxp26-lembrete.ics'; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
const nomePalco = p => infoPalco(p.palco).nome;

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
  return planejarDia({ dia: ctx.dia, agora: new Date(), ativacoes: ctx.dados.ativacoes, palcos: ctx.dados.palcos, estado: est, mapa: ctx.dados.mapa, origem: origemAtual(ctx), prioridade, soQuero: rotaSoQuero(ctx), duracao: duracaoDe(est.filas || {}, ctx.dados.dicas) });
}

// Quinta é Marvel Day: painéis da Marvel no Palco Omelete, ativações dos filmes e os lugares da Marvel.
function cartaoMarvel(ctx) {
  const m = marvel(ctx.dados.ativacoes, ctx.dados.palcos), est = ctx.store.get();
  const n = m.paineis.length + m.ativacoes.length;
  return `<details class="destaque recolhe" data-marvel${ctx.marvelAberto ? ' open' : ''}><summary><h3>Quinta é Marvel Day</h3><span>${n} itens</span></summary>
    <p>Dia inteiro dedicado à Marvel, com o painel de Vingadores: Doutor Destino e programação nos palcos Thunder, Blast e Omelete. Os outros estandes funcionam normalmente.</p>
    <div class="itens">
      ${m.paineis.map(p => `<div class="it"><span>${esc(p.titulo)}<small>${esc(infoPalco(p.palco).nome)}, ${p.ini}</small></span><button type="button" data-estrela="${p.id}" aria-pressed="${!!est.estrelas[p.id]}">${est.estrelas[p.id] ? '★ Marcado' : '☆ Quero ver'}</button></div>`).join('')}
      ${m.ativacoes.map(a => `<div class="it"><span>${esc(a.marca)}: ${esc(tituloCurto(a))}<small>${esc(local(a, ctx.dados.mapa))}</small></span><button type="button" data-slug="${esc(a.slug)}">Ver</button></div>`).join('')}
      ${m.lugares.map(l => `<div class="it"><span>${esc(l.nome)}<small>Estande ${l.id.replace('pino-', '')}</small></span><button type="button" data-ponto="${l.id}">Como chegar</button></div>`).join('')}
    </div>
    <label class="alternar"><input type="checkbox" data-pref-marvel ${est.prefs?.marvel ? 'checked' : ''}> Começar a rota de quinta pelas ativações da Marvel</label></details>`;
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

// Dicas dos grupos de WhatsApp (data/dicas.json): links de agendamento e macetes, recolhido por padrão.
const ROTULO = { agendamento: 'Agendamento', brinde: 'Brinde', fila: 'Fila', macete: 'Macete' };
function cartaoGrupo(dados) {
  const d = dados.dicas; if (!d) return '';
  const link = a => a.url ? `<a href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.marca)}</a>` : `<b>${esc(a.marca)}</b>`;
  return `<details class="grupo-dicas"><summary>Dicas: agendamentos, brindes e macetes</summary>
    <h3>Links de agendamento</h3><ul>${d.agendamentos.map(a => `<li>${link(a)}${a.obs ? `: ${esc(a.obs)}` : ''}</li>`).join('')}</ul>
    <h3>Brindes, filas e macetes</h3><ul>${d.dicas.map(x => `<li><b>${ROTULO[x.tipo]}${x.marca ? ` · ${esc(x.marca)}${typeof x.estande === 'number' ? ` (${x.estande})` : ''}` : ''}:</b> ${esc(x.texto)}${x.compra ? ' <i>Na compra.</i>' : ''}${x.origem ? ' <span class="de">(guia Jovvi)</span>' : ''}</li>`).join('')}</ul>
    <p class="aviso">Relatos de participantes nos grupos da CCXP (${esc(d.atualizado)}), não oficiais.${d.origens?.jovvi ? ` Os marcados (guia Jovvi) vêm do ${esc(d.origens.jovvi)}` : ''}</p></details>`;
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
      const quando = i.janela ? `${i.ini} às ${i.fim}${falta(i, agoraSP, ctx.dia) ? ', ' + falta(i, agoraSP, ctx.dia) : ''}` : (i.foraDoHorario ? 'Depois do horário do evento' : `por volta das ${i.ini}`);
      return `<li class="parada${i.janela ? ' fixo' : ''}${i.foraDoHorario ? ' fora' : ''}"><span class="n">${n}</span>
        <button type="button" class="abrir" data-slug="${esc(a.slug)}"><div class="hora">${quando}</div>
          <div class="t">${esc(a.marca)}: ${esc(tituloCurto(a))}</div>
          <div class="onde">${esc(local(a, dados.mapa))}</div>
          ${a.brinde ? `<div class="gift">Brinde: ${esc(a.brinde)}</div>` : ''}
          ${(() => { const m = filaEstimada(a, ctx.store.get().filas || {}, dados.dicas); return m >= 60 ? `<div class="alerta">Fila ~${duracaoTexto(m)}: vá cedo</div>` : ''; })()}
          ${a.agendamento !== 'nao' ? '<div class="alerta">Precisa de agendamento no app oficial</div>' : ''}
          ${i.conflito ? '<div class="alerta">Bate com outro compromisso</div>' : ''}
          ${i.foraDoHorario ? '<div class="onde">Provavelmente não cabe hoje</div>' : ''}</button>
        <button type="button" class="check" data-feito="${esc(a.slug)}" aria-pressed="false" aria-label="Marcar ${esc(a.marca)} como feito">${ICONE_CHECK}</button></li>`;
    }
    const p = i.ref, palco = infoPalco(p.palco).nome;
    if (i.tipo === 'painel') return `<li class="parada painel"><span class="n">★</span>
        <button type="button" class="abrir" data-palco="${p.id}"><div class="hora">Fila às ${i.ini}, painel às ${p.ini}</div>
        <div class="t">${esc(p.titulo)}</div><div class="onde">${palco}, termina por volta das ${p.fim}</div>
        ${i.conflito ? '<div class="alerta">Bate com outro compromisso</div>' : ''}</button><span></span></li>`;
    return `<li class="parada lembrete"><span class="n">☆</span>
        <button type="button" class="abrir" data-palco="${p.id}"><div class="hora">${p.ini}, se der tempo</div><div class="t">${esc(p.titulo)}</div><div class="onde">${palco}</div></button><span></span></li>`;
  };

  root.innerHTML = `<section data-view="hoje">
    ${agoraL.length ? `<div class="agora-bloco"><h3>Acontecendo agora</h3>${agoraL.map((i, k) => {
      const nome = i.tipo === 'painel' ? `${i.ref.titulo} (${nomePalco(i.ref)})` : `${i.ref.marca}: ${tituloCurto(i.ref)}`;
      return `<div class="ag"><div class="quando">${i.estado === 'agora' ? `Agora, termina em ${duracaoTexto(i.minutos)}` : `Começa em ${duracaoTexto(i.minutos)}`}</div>
        <div class="t">${esc(nome)}</div><div class="bts"><button type="button" data-ag-ir="${k}">Como chegar</button><button type="button" data-lembrar="${k}">Lembrar</button></div></div>`; }).join('')}</div>` : ''}
    ${seletorDia(ctx.dia)}
    ${ctx.dia === '03' ? cartaoMarvel(ctx) : ''}${cartaoDestaques(ctx)}
    <div class="perto" role="group" aria-label="Achar perto de você"><span>Achar perto:</span>
      <button type="button" data-perto="banheiro">Banheiro</button><button type="button" data-perto="hidratacao">Água</button><button type="button" data-perto="alimentacao">Comida</button><button type="button" data-perto="brinde">Brinde</button></div>
    ${cartaoGrupo(dados)}
    ${antesDoEvento && agendar.length ? `<div class="antes"><h3>Agende antes de ir</h3><p>Estas pedem horário marcado no app oficial da CCXP.</p>
      <ul>${agendar.map(a => `<li><a href="#" data-slug="${esc(a.slug)}">${esc(a.marca)}: ${esc(tituloCurto(a))}</a>${a.agendamento === 'misto' ? ' (ou fila no local)' : ''}</li>`).join('')}</ul></div>` : ''}
    ${depois ? fimEvento(dados, estado) : prox ? `<div class="proxima"><div class="rot">${agoraSP.dia === ctx.dia ? 'Próxima parada' : `Primeira parada, ${NOME_DIA[ctx.dia]}`}</div>
      <div class="nome">${esc(prox.ref.marca)}: ${esc(tituloCurto(prox.ref))}</div><div class="onde">${esc(local(prox.ref, dados.mapa))}</div>
      ${prox.ref.brinde ? `<div class="gift">Brinde: ${esc(prox.ref.brinde)}</div>` : ''}
      <div class="acoes2"><button type="button" class="principal" data-feito="${esc(prox.ref.slug)}">Já fiz</button>
        <button type="button" data-slug="${esc(prox.ref.slug)}">Como participar</button>
        ${prox.ref.x !== undefined ? '<button type="button" data-rota>Ver rota</button>' : ''}</div></div>`
      : `<p class="vazio">Nada pendente para ${NOME_DIA[ctx.dia]}. Veja outras ativações na aba Caça.</p>`}
    <a class="bt-montar" href="#montar"><b>Montar meu dia</b><span>${queroDoDia(ctx) ? `${queroDoDia(ctx)} escolhidas · ajustar` : 'Escolha suas ativações e veja se cabe'}</span></a>
    <h2 id="rota-titulo">Rota de ${NOME_DIA[ctx.dia]}</h2>
    ${queroDoDia(ctx) ? `<div class="seg rota-modo" role="group" aria-label="Quais ativações entram na rota">
      <button type="button" data-rota-modo="minhas" aria-pressed="${rotaSoQuero(ctx)}">Minhas (${queroDoDia(ctx)})</button>
      <button type="button" data-rota-modo="todas" aria-pressed="${!rotaSoQuero(ctx)}">Todas do dia</button></div>`
      : '<p class="sub dica-quero">Quer uma rota só com as suas? Marque as ativações como <b>Quero</b> na aba Caça.</p>'}
    <div class="ondeestou"><span>Você está ${origemAtual(ctx) ? esc((origemAtual(ctx).nome || '').replace(/^(de|do|de perto de) /, '')) || 'no ponto marcado' : 'na entrada'}</span><button type="button" data-aqui>Mudar</button></div>
    <p class="sub">A rota sai daí, parada mais perto primeiro, com os horários fixos encaixados. Toque no círculo quando terminar uma e a rota recomeça de lá.</p>
    ${(() => { // o que não cabe no horário do dia fica recolhido no fim, para a rota não virar uma lista de 98
      const cabe = itens.filter(i => !i.foraDoHorario), fora = itens.filter(i => i.foraDoHorario);
      return `<ol class="rota">${cabe.map(parada).join('')}</ol>${fora.length ? `<details class="fora-rota"><summary>Mais ${fora.length} ${fora.length === 1 ? 'ativação que não cabe' : 'ativações que não cabem'} hoje</summary>
        <p class="sub">Passam do horário do evento se você fizer todas as de cima. Escolha as suas em Montar meu dia.</p><ol class="rota">${fora.map(parada).join('')}</ol></details>` : ''}`; })()}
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
  const dm = root.querySelector('details[data-marvel]'); if (dm) dm.ontoggle = () => { ctx.marvelAberto = dm.open; };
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

