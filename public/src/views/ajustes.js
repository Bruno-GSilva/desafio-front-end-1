// Ajustes: tutorial, backup e recomeçar. Abre pela engrenagem do cabeçalho.
const sheet = () => document.getElementById('sheet');

const RESETS = [
  ['progresso', 'Limpar ativações feitas', 'Desmarca Feito, Quero, Pular e as notas. Estrelas dos palcos ficam.'],
  ['estrelas', 'Limpar estrelas dos palcos', 'Tira todos os painéis e sessões marcados.'],
  ['tudo', 'Apagar tudo e começar do zero', 'Volta o app como no primeiro uso, com o tutorial.'],
];

export function abrirAjustes(ctx) {
  const s = sheet();
  s.innerHTML = `<article class="detalhe ajustes" role="dialog" aria-modal="true" aria-labelledby="aj">
    <button type="button" class="fechar" aria-label="Fechar">×</button>
    <h2 id="aj">Ajustes</h2>
    <div class="bloco"><h3>Como usar</h3><button type="button" class="linha-aj" data-tutorial>Ver tutorial de novo</button></div>
    <div class="bloco"><h3>Backup</h3>
      <p>O progresso fica salvo só neste celular${ctx.store.persistente ? '' : ', e agora não está salvando'}. Copie o código antes de trocar de aparelho.</p>
      <div class="lado"><button type="button" data-bk="copiar">Copiar backup</button><button type="button" data-bk="colar">Restaurar backup</button></div>
      <div class="bkarea" hidden><textarea aria-label="Código de backup" placeholder="Cole aqui o código do backup"></textarea><button type="button" data-bk="aplicar">Restaurar</button></div></div>
    <div class="bloco"><h3>Recomeçar</h3>
      ${RESETS.map(([k, t, d]) => `<button type="button" class="linha-aj perigo" data-reset="${k}"><b>${t}</b><small>${d}</small></button>`).join('')}</div>
    <p class="aviso">App de fã, não oficial. Os dados vêm do site da CCXP e podem mudar durante o evento; na dúvida, confira com a equipe do estande.</p>
  </article>`;
  s.hidden = false;
  const fechar = () => { s.hidden = true; s.innerHTML = ''; };
  s.querySelector('.fechar').onclick = fechar;
  s.onclick = (e) => { if (e.target === s) fechar(); };
  s.querySelector('[data-tutorial]').addEventListener('click', fechar);

  const area = s.querySelector('.bkarea');
  s.querySelector('[data-bk=copiar]').onclick = async () => {
    const cod = ctx.store.exportar();
    try { await navigator.clipboard.writeText(cod); ctx.toast('Backup copiado. Guarde nas suas notas.'); }
    catch { area.hidden = false; area.querySelector('textarea').value = cod; ctx.toast('Copie o código abaixo.'); }
  };
  s.querySelector('[data-bk=colar]').onclick = () => { area.hidden = false; const t = area.querySelector('textarea'); t.value = ''; t.focus(); };
  s.querySelector('[data-bk=aplicar]').onclick = () => {
    if (ctx.store.importar(area.querySelector('textarea').value)) { ctx.toast('Progresso restaurado.'); fechar(); ctx.rerender(); }
    else ctx.toast('Esse código não é um backup válido.');
  };

  // Toque duas vezes para apagar: o primeiro toque só pede confirmação.
  s.querySelectorAll('[data-reset]').forEach((b) => {
    let armado = null;
    b.onclick = () => {
      if (!armado) {
        b.classList.add('armado'); b.querySelector('small').textContent = 'Toque de novo para confirmar. Não dá para desfazer.';
        armado = setTimeout(() => { armado = null; b.classList.remove('armado'); b.querySelector('small').textContent = RESETS.find(r => r[0] === b.dataset.reset)[2]; }, 4000);
        return;
      }
      clearTimeout(armado);
      const parte = b.dataset.reset;
      ctx.store.resetar(parte);
      if (parte === 'tudo') { try { localStorage.removeItem('cacador-tutorial-2'); } catch {} }
      ctx.toast({ progresso: 'Ativações desmarcadas.', estrelas: 'Estrelas removidas.', tudo: 'App zerado.' }[parte]);
      fechar(); ctx.rerender();
      if (parte === 'tudo') document.querySelector('[data-tutorial]')?.click();
    };
  });
}
