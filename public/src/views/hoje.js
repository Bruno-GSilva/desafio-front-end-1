import { planejarDia } from '../roteiro.js';
import { DIAS_BRUNO, NOME_DIA, emSP, minutos } from '../tempo.js';
import { esc, local, tituloCurto } from '../util.js';

export const seletorDia = (dia, attr = 'data-dia') => `<div class="seg" role="group" aria-label="Dia">${DIAS_BRUNO.map(d =>
  `<button type="button" ${attr}="${d}" aria-pressed="${d === dia}">${NOME_DIA[d]}</button>`).join('')}</div>`;

const brinde = a => a.brinde ? `<span class="brinde">🎁 ${esc(a.brinde)}</span>` : '';

function contagem(item, agoraSP, dia) {
  if (!agoraSP || agoraSP.dia !== dia) return '';
  const now = minutos(agoraSP.hora), ini = minutos(item.ini), fim = minutos(item.fim);
  if (item.tipo === 'ativacao' && !item.janela) return '';
  if (now < ini) return `<span class="conta">em ${ini - now} min</span>`;
  if (now < fim) return `<span class="conta">termina em ${fim - now} min</span>`;
  return '';
}

export function render(root, ctx) {
  const { dados, store } = ctx;
  const estado = store.get();
  const agora = new Date(); const agoraSP = emSP(agora);
  const itens = planejarDia({ dia: ctx.dia, agora, ativacoes: dados.ativacoes, palcos: dados.palcos, estado, mapa: dados.mapa });
  const antesDoEvento = agoraSP.data < '2026-12-03';
  const agendar = dados.ativacoes.filter(a => a.agendamento !== 'nao' && a.dias.some(d => DIAS_BRUNO.includes(d)) && estado.status[a.slug] !== 'feito');
  const prox = itens.find(i => i.tipo === 'ativacao');

  const linha = i => {
    if (i.tipo === 'ativacao') {
      const a = i.ref;
      return `<li class="item${i.janela ? ' janela' : ''}${i.foraDoHorario ? ' fora' : ''}"><div class="hora">${i.ini}${i.janela ? `<small>até ${i.fim}</small>` : ''}</div>
        <button type="button" class="corpo" data-slug="${esc(a.slug)}"><div class="t">${esc(a.marca)}: ${esc(tituloCurto(a))}${contagem(i, agoraSP, ctx.dia)}</div>
        <div class="m">${esc(local(a, dados.mapa))}${a.senha ? ' · senhas em horários fixos' : ''}${a.agendamento !== 'nao' ? ' · agendar no app oficial' : ''}</div>${brinde(a)}
        ${i.conflito ? '<div class="conflito">Bate com outro compromisso</div>' : ''}${i.foraDoHorario ? '<div class="m">Provavelmente não cabe hoje</div>' : ''}</button></li>`;
    }
    const p = i.ref;
    const palco = p.palco === 'thunder' ? 'Palco Thunder' : 'Palco Omelete';
    if (i.tipo === 'painel') return `<li class="item painel"><div class="hora">${i.ini}<small>fila</small></div>
        <button type="button" class="corpo" data-palco="${p.id}"><div class="t">${esc(p.titulo)}${contagem({ ...i, ini: p.ini }, agoraSP, ctx.dia)}</div>
        <div class="m">${palco} · painel às ${p.ini}, fim ~${p.fim}. Entre na fila às ${i.ini}.</div>${i.conflito ? '<div class="conflito">Bate com outro compromisso</div>' : ''}</button></li>`;
    return `<li class="item lembrete"><div class="hora">${p.ini}<small>se der</small></div>
        <button type="button" class="corpo" data-palco="${p.id}"><div class="t">${esc(p.titulo)}</div><div class="m">${palco}</div></button></li>`;
  };

  root.innerHTML = `<section data-view="hoje">
    ${seletorDia(ctx.dia)}
    ${antesDoEvento && agendar.length ? `<div class="antes"><h3>Antes de ir: agende no app oficial da CCXP</h3>
      <ul>${agendar.map(a => `<li><a href="#" data-slug="${esc(a.slug)}">${esc(a.marca)}: ${esc(tituloCurto(a))}</a> (${a.agendamento === 'app' ? 'só com agendamento' : 'agendamento ou fila'})</li>`).join('')}</ul></div>` : ''}
    ${prox ? `<div class="agora"><small>${agoraSP.dia === ctx.dia ? 'Próxima parada' : `Primeira parada de ${NOME_DIA[ctx.dia]}`}</small>
      <div class="t">${esc(prox.ref.marca)}: ${esc(tituloCurto(prox.ref))}</div><div class="m">${esc(local(prox.ref, dados.mapa))}</div>
      ${prox.ref.brinde ? `<div class="m">🎁 ${esc(prox.ref.brinde)}</div>` : ''}
      <button type="button" data-slug="${esc(prox.ref.slug)}">Como participar</button></div>` : `<p class="vazio">Nada pendente para ${NOME_DIA[ctx.dia]}. Veja a aba Caça.</p>`}
    <h2>Roteiro de ${NOME_DIA[ctx.dia]}</h2>
    <p class="sub">Ativações próximas agrupadas; horários fixos e painéis com estrela já encaixados. Marque “feito” e o roteiro se refaz.</p>
    <ol class="tl">${itens.map(linha).join('')}</ol>
    ${rodapeBackup(store)}
  </section>`;

  root.querySelectorAll('[data-dia]').forEach(b => b.onclick = () => { ctx.dia = b.dataset.dia; render(root, ctx); });
  root.querySelectorAll('[data-slug]').forEach(b => b.onclick = e => { e.preventDefault(); ctx.abrirDetalhe(b.dataset.slug); });
  root.querySelectorAll('[data-palco]').forEach(b => b.onclick = () => { ctx.palcoAlvo = b.dataset.palco; location.hash = '#palcos'; });
  ligarBackup(root, ctx);
}

export const rodapeBackup = store => `<div class="backup">
  <div>Seu progresso fica salvo só neste celular${store.persistente ? '' : ' (agora não está salvando!)'}.</div>
  <button type="button" data-bk="copiar">Copiar backup</button><button type="button" data-bk="colar">Colar backup</button>
  <div class="bkarea" hidden><textarea aria-label="Código de backup"></textarea><button type="button" data-bk="aplicar">Restaurar</button></div></div>`;

export function ligarBackup(root, ctx) {
  const area = root.querySelector('.bkarea'); if (!area) return;
  root.querySelector('[data-bk=copiar]').onclick = async () => {
    const cod = ctx.store.exportar();
    try { await navigator.clipboard.writeText(cod); ctx.toast('Backup copiado. Cole num lugar seguro (ex.: suas notas).'); }
    catch { area.hidden = false; area.querySelector('textarea').value = cod; ctx.toast('Copie o código abaixo.'); }
  };
  root.querySelector('[data-bk=colar]').onclick = () => { area.hidden = false; area.querySelector('textarea').value = ''; area.querySelector('textarea').focus(); };
  root.querySelector('[data-bk=aplicar]').onclick = () => {
    if (ctx.store.importar(area.querySelector('textarea').value)) { ctx.toast('Progresso restaurado.'); ctx.rerender(); }
    else ctx.toast('Esse código não é um backup válido.');
  };
}
