// Tutorial de primeira visita: percorre as abas de verdade e aponta cada controle com um recorte de luz.
import { esc } from './util.js';

const CHAVE = 'cacador-tutorial-2';
const PASSOS = [
  { aba: 'hoje', alvo: null, titulo: 'Bem-vindo ao Caçador',
    texto: 'Em poucos passos você aprende a usar o app. Ele junta todas as ativações e brindes da CCXP26 numa rota pelo pavilhão, e funciona sem internet lá dentro. Dá para rever este tutorial no botão ? lá em cima.' },
  { aba: 'hoje', alvo: '.seg', titulo: 'Escolha o dia',
    texto: 'Cada dia tem a própria rota. No dia do evento, o app já abre no dia certo. Na quinta, que é o Marvel Day, aparece um quadro só da Marvel.' },
  { aba: 'hoje', alvo: '.ondeestou', titulo: 'Diga onde você está',
    texto: 'Toque em Mudar e escolha o estande, palco ou ponto mais perto de você. A rota passa a sair dali.' },
  { aba: 'hoje', alvo: '.proxima', titulo: 'Sua próxima parada',
    texto: 'A placa amarela mostra para onde ir e qual é o brinde. Terminou? Toque em “Já fiz” e a rota recomeça a partir dali.' },
  { aba: 'mapa', alvo: '.mapa-ctl', titulo: 'Rota, Trajeto e Tudo',
    texto: 'Rota mostra o caminho do dia pelos estandes. Trajeto leva de um ponto a outro: toque no mapa onde quer ir. Tudo mostra todos os estandes com o logo da marca.' },
  { aba: 'mapa', alvo: '.mapa-fab', titulo: 'Botões do mapa',
    texto: 'O azul marca onde você está. 2D mostra o mapa de cima, bom para se localizar; 3D volta à vista inclinada. O alvo centraliza o mapa em você.' },
  { aba: 'caca', alvo: '.busca', titulo: 'Procure qualquer ativação',
    texto: 'Busque por marca ou brinde e use os filtros “Tem brinde”, “Marvel” ou “Sem agendamento”. O círculo à esquerda marca como feita.' },
  { aba: 'palcos', alvo: '.estrela', titulo: 'Painéis que você não quer perder',
    texto: 'Dê estrela num painel do Thunder ou do Omelete. “Garantir” reserva o tempo de fila na rota; “Se der” só lembra o horário.' },
  { aba: 'hoje', alvo: null, titulo: 'Deixe pronto para o evento',
    texto: 'Adicione à tela inicial agora, com internet: no Android, menu ⋮ e “Adicionar à tela inicial”; no iPhone, Compartilhar e “Adicionar à Tela de Início”. Depois ele abre mesmo sem sinal.' },
];

export const tutorialVisto = () => { try { return localStorage.getItem(CHAVE) === '1'; } catch { return true; } };
const marcarVisto = () => { try { localStorage.setItem(CHAVE, '1'); } catch {} };

export function iniciarTutorial() {
  let i = 0;
  const camada = document.createElement('div');
  camada.className = 'tutorial'; camada.setAttribute('role', 'dialog'); camada.setAttribute('aria-modal', 'true'); camada.setAttribute('aria-labelledby', 'tut-t');
  camada.innerHTML = '<div class="foco"></div><div class="balao"></div>';
  document.body.appendChild(camada);
  const foco = camada.querySelector('.foco'), balao = camada.querySelector('.balao');

  const fechar = () => { marcarVisto(); camada.remove(); removeEventListener('resize', posicionar); if (location.hash !== '#hoje') location.hash = '#hoje'; };

  function posicionar() {
    const p = PASSOS[i], el = p.alvo && document.querySelector(p.alvo);
    const vh = innerHeight, m = 6;
    if (el) {
      const r = el.getBoundingClientRect();
      Object.assign(foco.style, { display: 'block', left: r.left - m + 'px', top: r.top - m + 'px', width: r.width + 2 * m + 'px', height: r.height + 2 * m + 'px' });
      camada.classList.add('com-foco');
      const embaixo = r.bottom + 16 + balao.offsetHeight < vh - 70;
      balao.style.top = embaixo ? r.bottom + 14 + 'px' : Math.max(12, r.top - 14 - balao.offsetHeight) + 'px';
    } else {
      foco.style.display = 'none'; camada.classList.remove('com-foco');
      balao.style.top = Math.max(16, (vh - balao.offsetHeight) / 2 - 30) + 'px';
    }
  }

  function mostrar() {
    const p = PASSOS[i];
    if (location.hash.slice(1) !== p.aba) location.hash = '#' + p.aba;
    balao.innerHTML = `<div class="passo">${i + 1} de ${PASSOS.length}</div><h2 id="tut-t">${esc(p.titulo)}</h2><p>${esc(p.texto)}</p>
      <div class="tut-acoes">${i < PASSOS.length - 1 ? '<button type="button" data-tut="pular">Pular</button>' : '<span></span>'}
      <span class="dir">${i > 0 ? '<button type="button" data-tut="volta">Voltar</button>' : ''}<button type="button" class="principal" data-tut="prox">${i === PASSOS.length - 1 ? 'Começar' : 'Próximo'}</button></span></div>`;
    balao.querySelector('[data-tut=prox]').onclick = () => { if (i === PASSOS.length - 1) fechar(); else { i++; mostrar(); } };
    balao.querySelector('[data-tut=volta]')?.addEventListener('click', () => { i--; mostrar(); });
    balao.querySelector('[data-tut=pular]')?.addEventListener('click', fechar);
    // espera a aba desenhar, traz o alvo para a tela e posiciona
    foco.style.display = 'none'; balao.style.visibility = 'hidden';
    setTimeout(() => {
      const el = p.alvo && document.querySelector(p.alvo);
      if (el && !el.closest('.mapa-wrap')) { el.scrollIntoView({ block: 'center' }); }
      setTimeout(() => { posicionar(); balao.style.visibility = ''; balao.querySelector('[data-tut=prox]').focus(); }, 120);
    }, 280);
  }

  addEventListener('resize', posicionar);
  camada.addEventListener('keydown', e => { if (e.key === 'Escape') fechar(); });
  mostrar();
}
