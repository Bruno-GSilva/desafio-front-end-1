import { abrirAjustes } from './views/ajustes.js';
import { criarStore } from './store.js';
import { diaPadrao, eventoAcabou } from './tempo.js';
import * as hoje from './views/hoje.js';
import * as caca from './views/caca.js';
import * as palcos from './views/palcos.js';
import * as mapa3d from './views/mapa3d.js';
import * as montar from './views/montar.js';
import { abrirDetalhe } from './views/detalhe.js';
import { esc } from './util.js';
import { iniciarTutorial, tutorialVisto } from './tutorial.js';
import { listarPontos } from './pontos.js';

const app = document.getElementById('app');
const VIEWS = { hoje, caca, mapa: mapa3d, palcos, montar };
const store = criarStore();

const ler = async p => { const r = await fetch(p, { cache: 'no-cache' }); if (!r.ok) throw new Error(p + ' ' + r.status); return r.json(); };

function toast(msg) {
  const t = document.getElementById('toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.h); toast.h = setTimeout(() => { t.hidden = true; }, 3500);
}

async function iniciar() {
  let dados;
  try {
    const [ativacoes, palcosL, mapa, dicas] = await Promise.all([ler('data/ativacoes.json'), ler('data/palcos.json'), ler('data/mapa.json'), ler('data/dicas.json').catch(() => null)]);
    dados = { ativacoes, palcos: palcosL, mapa, dicas, porSlug: Object.fromEntries(ativacoes.map(a => [a.slug, a])) };
    dados.pontos = listarPontos(mapa, ativacoes);
  } catch (e) {
    app.innerHTML = `<p class="vazio">Não consegui abrir os dados. Conecte-se à internet uma vez para o app guardar tudo no celular.</p>`;
    return;
  }
  const ctx = {
    dados, store, toast, dia: diaPadrao(new Date()), filtros: {}, foco: null,
    abrirDetalhe: slug => abrirDetalhe(slug, ctx),
    rerender: () => render(),
    marcarFeito(slug, feito) {
      const a = dados.porSlug[slug];
      store.setStatus(slug, feito ? 'feito' : null);
      if (feito && a?.x !== undefined) store.setPosicao({ x: a.x, y: a.y, t: Date.now(), nome: typeof a.estande === 'number' ? `do estande ${a.estande} (${a.marca})` : `de perto de ${a.marca}` });
      placar();
      if (feito) pow();
    },
    irMapa: alvo => { ctx.foco = alvo; location.hash = '#mapa'; if (atual === 'mapa') render(); },
  };
  let atual = null;
  function render() {
    const nome = (location.hash.slice(1) || 'hoje');
    const v = VIEWS[nome] ? nome : 'hoje';
    if (atual === 'mapa' && v !== 'mapa') mapa3d.pausar();
    atual = v;
    document.querySelectorAll('.abas a').forEach(a => { if (a.getAttribute('href') === '#' + v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    VIEWS[v].render(app, ctx);
    placar();
  }
  function placar() {
    const st = store.get().status;
    const feitas = Object.entries(st).filter(([, s]) => s === 'feito');
    const brindes = feitas.filter(([k]) => dados.porSlug[k]?.brinde).length;
    const total = dados.ativacoes.filter(a => a.dias.length).length;
    document.getElementById('placar').innerHTML = `<b>${feitas.length}/${total}</b> feitas<span class="pl-b">, ${brindes} brindes</span>`;
    document.getElementById('barra').style.width = (100 * feitas.length / total).toFixed(1) + '%';
  }
  ctx.placar = placar;
  const topo = document.querySelector('.topo');
  if (topo) {
    const medir = () => document.documentElement.style.setProperty('--topo', topo.getBoundingClientRect().height + 'px');
    medir();
    if ('ResizeObserver' in window) new ResizeObserver(medir).observe(topo);
    addEventListener('resize', medir);
  }
  window.addEventListener('hashchange', () => { window.scrollTo(0, 0); render(); });
  // Botão "voltar" do celular fecha a folha aberta em vez de sair do app
  const folha = document.getElementById('sheet'); let empilhada = false, voltando = false;
  new MutationObserver(() => {
    if (!folha.hidden && !empilhada) { history.pushState({ folha: 1 }, ''); empilhada = true; }
    else if (folha.hidden && empilhada) { empilhada = false; if (!voltando) { voltando = true; history.back(); } }
  }).observe(folha, { attributes: true, attributeFilter: ['hidden'] });
  window.addEventListener('popstate', () => { if (voltando) { voltando = false; return; } if (empilhada) { empilhada = false; folha.hidden = true; } });
  render();
  if (!tutorialVisto()) iniciarTutorial();
  document.addEventListener('click', e => { if (e.target.closest('[data-tutorial]')) { e.preventDefault(); iniciarTutorial(); } else if (e.target.closest('[data-ajustes]')) { e.preventDefault(); abrirAjustes(ctx); } });

  if (!store.persistente) toast('O progresso não está sendo salvo neste navegador. Use “copiar backup”.');
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
    navigator.serviceWorker.addEventListener('message', e => {
      if (e.data?.tipo === 'dados-atualizados') { toast('Dados atualizados. Recarregando…'); setTimeout(() => location.reload(), 1200); }
    });
  }
}

// Depois do evento: só um aviso no meio da tela (testes de navegador pulam com a chave 'cacador-sem-fim').
const semFim = () => { try { return localStorage.getItem('cacador-sem-fim') === '1'; } catch { return false; } };
function avisoFinal() {
  document.body.className = 'fim';
  document.body.innerHTML = `<main class="fim-aviso" role="main"><div class="fim-card">
    <p class="fim-marca">Caçador <span class="ed">CCXP26</span></p>
    <h1>Obrigado por usar o meu site da CCXP!</h1>
    <p>Se quiser que eu continue com o projeto, pode entrar em contato comigo:</p>
    <a class="fim-tel" href="https://wa.me/5585997489130" target="_blank" rel="noopener">(85) 99748-9130</a>
  </div></main>`;
}
if (eventoAcabou() && !semFim()) avisoFinal();
else {
  iniciar().catch(e => { app.innerHTML = `<p class="vazio">Erro ao abrir: ${esc(e.message)}</p>`; });
  if (!semFim()) { const t = setInterval(() => { if (eventoAcabou()) { clearInterval(t); location.reload(); } }, 30000); }
}

// Onomatopeia de gibi ao marcar uma ativação como feita (some sozinha; nada para quem pediu menos movimento).
const POWS = ['POW!', 'TCHAM!', 'ZAP!', 'BOOM!', 'KAPOW!'];
function pow() {
  try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch { return; }
  const el = document.createElement('div');
  el.className = 'pow'; el.setAttribute('aria-hidden', 'true');
  el.textContent = POWS[Math.floor(Math.random() * POWS.length)];
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 900);
}
