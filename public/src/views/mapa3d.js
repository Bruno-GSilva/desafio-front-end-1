import { esc, NOME_ICONE, tituloCurto, logoDe, blocoLogo } from '../util.js';
import { abrirDetalhe } from './detalhe.js';
import { roteiroDoDia, origemAtual, ICONE_CHECK } from './hoje.js';
import { DIAS_BRUNO, NOME_DIA } from '../tempo.js';
import { listarPontos, maisProximo, buscarPontos } from '../pontos.js';
import { instrucoes, pertoDe, brindePerto, caminho, marvel, destaquesDoDia } from '../guia.js';

// Pavilhão em 3D (ou 2D de cima): a ilustração oficial é a textura do chão, então tudo fica alinhado por construção.
// Rota: a rota do dia pelos corredores, marcada nos estandes (número do próprio estande, nunca a ordem).
// Trajeto: de um ponto a outro. Tudo: todos os estandes com logo.
const W = 48;
let H = 15.1;
let st = null;
let plano = false; // mapa simplificado (só nomes, sem desenho): só 2D, sem hastes, linha fina
window.__mapaFrames = 0; window.__mapaRota = 0; window.__mapaIr = 0;

const PLACA = 0xffd400;
const SERV = { banheiro: 'Banheiro', hidratacao: 'Água', alimentacao: 'Comida', posto_medico: 'Posto médico', guarda_volumes: 'Guarda-volumes', informacoes: 'Informações' };
const CURTO = { palco_thunder: 'Thunder', palco_omelete: 'Omelete', palco_blast: 'Blast!', palco_omni: 'Omni', guilda: 'Guilda', magic_market: 'Magic Market', artists_valley: "Artists' Valley", ccxp_store: 'CCXP Store', ccxplay: 'CCXPlay', cosplay_universe: 'Cosplay Universe', fotos_autografos: 'Fotos e autógrafos', fotos_creators: 'Fotos Creators', lounge_creators: 'Lounge Creators' };
const TOPO = 0.36;
const ICONE = {
  pessoa: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="6.5" r="3"/><path d="M7 21v-6.5a5 5 0 0 1 10 0V21"/></svg>',
  centro: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>',
  busca: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>',
  servicos: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c3 4 5 6.5 5 9a5 5 0 0 1-10 0c0-2.5 2-5 5-9z"/></svg>',
};

const mundo = p => new THREE.Vector3((p.x - 0.5) * W, 0, (p.y - 0.5) * H);

// ---------- etiquetas: tamanho estável na tela e sem sobreposição ----------
const ESCALAVEIS = new Set();
function escalavel(s, f, maxH, ratio = 1, prio = 10) { s.userData.esc = { f, maxH, ratio }; s.userData.prio = prio; ESCALAVEIS.add(s); return s; }
const _v = new THREE.Vector3(), _p = new THREE.Vector3();
const naCena = o => { for (let x = o.parent; x; x = x.parent) if (!x.visible) return false; return true; };
function ajustarEscalas(cam, alturaTela) {
  const k = 2 * Math.tan(cam.fov * Math.PI / 360), caixas = [], lista = [];
  for (const s of ESCALAVEIS) {
    if (!s.parent) { ESCALAVEIS.delete(s); continue; }
    const { f, maxH, ratio } = s.userData.esc;
    s.getWorldPosition(_v);
    const d = cam.position.distanceTo(_v), h = Math.min(maxH, f * d * k);
    s.scale.set(h * ratio, h, 1);
    if (naCena(s)) lista.push({ s, d, h, ratio });
  }
  // a de maior prioridade fica; as que encostam nela somem até haver espaço (zoom)
  lista.sort((a, b) => b.s.userData.prio - a.s.userData.prio || a.d - b.d);
  for (const o of lista) {
    o.s.getWorldPosition(_p).project(cam);
    const ph = o.h / (o.d * k) * alturaTela, pw = ph * o.ratio, cx = _p.x, cy = _p.y;
    const r = { x0: cx * alturaTela * cam.aspect / 2 - pw / 2, x1: cx * alturaTela * cam.aspect / 2 + pw / 2, y0: cy * alturaTela / 2 - ph / 2, y1: cy * alturaTela / 2 + ph / 2 };
    const bate = o.s.userData.prio < 90 && caixas.some(c => r.x0 < c.x1 && r.x1 > c.x0 && r.y0 < c.y1 && r.y1 > c.y0);
    o.s.visible = !bate;
    if (!bate) caixas.push(r);
  }
}

function textura(desenhar, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; desenhar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
const FONTE = a => `800 ${a}px Overpass, system-ui, sans-serif`;
const retangulo = (g, w, h, r) => { g.beginPath(); g.moveTo(r, 0); g.arcTo(w, 0, w, h, r); g.arcTo(w, h, 0, h, r); g.arcTo(0, h, 0, 0, r); g.arcTo(0, 0, w, 0, r); g.closePath(); };
const sprite = t => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.renderOrder = 6; return s; };

function etiqueta(texto, { fundo = '#1d1f24', cor = '#ffffff', escala = 1, prio = 10 } = {}) {
  const alto = 64, g0 = document.createElement('canvas').getContext('2d'); g0.font = FONTE(alto * .56);
  const w = Math.ceil(g0.measureText(texto).width + alto * .6);
  const s = sprite(textura((g, w, h) => {
    g.fillStyle = fundo; retangulo(g, w, h, 12); g.fill();
    g.fillStyle = cor; g.font = FONTE(h * .56); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(texto, w / 2, h * .56);
  }, w, alto));
  return escalavel(s, .028 * escala, .42 * escala, w / alto, prio);
}

// Cartão do estande: logo da marca com o número do estande no canto (o mesmo número do desenho).
function cartaoEstande(n, mapa, { destaque = false, f = .05, maxH = .8, prio = 40 } = {}) {
  const l = logoDe(n, mapa);
  if (!l) return etiqueta(String(n), { fundo: destaque ? '#ffd400' : '#ffffff', cor: '#1d1f24', escala: 1.4, prio });
  const W2 = 256, H2 = 128, c = document.createElement('canvas'); c.width = W2; c.height = H2;
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
  const desenhar = img => {
    const g = c.getContext('2d'); g.clearRect(0, 0, W2, H2);
    g.fillStyle = destaque ? '#ffd400' : '#1d1f24'; retangulo(g, W2, H2, 18); g.fill();
    g.fillStyle = l.claro ? '#1d1f24' : '#ffffff'; g.save(); g.translate(6, 6); retangulo(g, W2 - 12, H2 - 12, 13); g.fill(); g.restore();
    if (img) { const k = Math.min((W2 - 70) / img.width, (H2 - 30) / img.height); const w = img.width * k, h = img.height * k; g.drawImage(img, 44 + (W2 - 50 - w) / 2, (H2 - h) / 2, w, h); }
    g.fillStyle = destaque ? '#ffd400' : '#1d1f24'; g.beginPath(); g.arc(30, 30, 24, 0, 7); g.fill();
    g.fillStyle = destaque ? '#1d1f24' : '#ffffff'; g.font = FONTE(String(n).length > 1 ? 26 : 30); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 30, 32);
    t.needsUpdate = true; if (st) st.sujo = true;
  };
  desenhar(null);
  const img = new Image(); img.onload = () => desenhar(img); img.src = l.src;
  return escalavel(sprite(t), f, maxH, 2, prio);
}

// Ícones de serviço desenhados no canvas (sem depender de emoji do aparelho)
const COR_SERV = { banheiro: '#1f6fb2', hidratacao: '#1597c9', alimentacao: '#d9541e', posto_medico: '#c8202f', guarda_volumes: '#6b4fb3', informacoes: '#1d1f24' };
function desenharIcone(g, tipo, w) {
  const c = w / 2; g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = w * .07; g.lineCap = g.lineJoin = 'round';
  const txt = (t, k) => { g.font = FONTE(w * k); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, c, c + w * .03); };
  if (tipo === 'banheiro') txt('WC', .34);
  else if (tipo === 'hidratacao') { g.beginPath(); g.moveTo(c, w * .2); g.bezierCurveTo(c + w * .26, w * .5, c + w * .2, w * .78, c, w * .78); g.bezierCurveTo(c - w * .2, w * .78, c - w * .26, w * .5, c, w * .2); g.fill(); }
  else if (tipo === 'alimentacao') { g.beginPath(); g.moveTo(c - w * .14, w * .22); g.lineTo(c - w * .14, w * .78); g.moveTo(c - w * .24, w * .22); g.lineTo(c - w * .24, w * .4); g.quadraticCurveTo(c - w * .14, w * .5, c - w * .04, w * .4); g.lineTo(c - w * .04, w * .22); g.moveTo(c + w * .16, w * .78); g.lineTo(c + w * .16, w * .22); g.quadraticCurveTo(c + w * .3, w * .3, c + w * .26, w * .5); g.lineTo(c + w * .16, w * .5); g.stroke(); }
  else if (tipo === 'posto_medico') { g.fillRect(c - w * .08, w * .24, w * .16, w * .52); g.fillRect(c - w * .26, c - w * .08, w * .52, w * .16); }
  else if (tipo === 'guarda_volumes') { g.strokeRect(c - w * .2, c - w * .04, w * .4, w * .3); g.beginPath(); g.arc(c, c - w * .06, w * .13, Math.PI, 0); g.stroke(); }
  else txt('i', .5);
}
function iconeServico(tipo) {
  return escalavel(sprite(textura((g, w, h) => {
    g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, h / 2, w / 2, 0, 7); g.fill();
    g.fillStyle = COR_SERV[tipo]; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 7, 0, 7); g.fill();
    desenharIcone(g, tipo, w);
  }, 128, 128)), .036, .5, 1, 30);
}

// Bonequinho "você está aqui": cabeça, corpo e um anel no chão.
function boneco() {
  const g = new THREE.Group(), azul = new THREE.MeshLambertMaterial({ color: 0x1f6fb2 }), branco = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide });
  const anel = new THREE.Mesh(new THREE.RingGeometry(.2, .3, 28), new THREE.MeshBasicMaterial({ color: 0x1f6fb2, transparent: true, opacity: .45, side: THREE.DoubleSide }));
  anel.rotation.x = -Math.PI / 2; anel.position.y = .02; g.add(anel);
  const corpo = new THREE.Mesh(new THREE.CylinderGeometry(.09, .12, .26, 16), azul); corpo.position.y = .2; g.add(corpo);
  const ombro = new THREE.Mesh(new THREE.SphereGeometry(.09, 16, 10), azul); ombro.scale.y = .6; ombro.position.y = .33; g.add(ombro);
  const cabeca = new THREE.Mesh(new THREE.SphereGeometry(.085, 18, 14), azul); cabeca.position.y = .46; g.add(cabeca);
  const contorno = new THREE.Mesh(new THREE.SphereGeometry(.1, 18, 14), branco); contorno.position.y = .46; g.add(contorno);
  g.scale.setScalar(1.35);
  return g;
}
const GEO = {};
function haste(altura, cor = 0x1d1f24) {
  GEO.haste ??= new THREE.CylinderGeometry(.025, .025, 1, 6);
  const h = new THREE.Mesh(GEO.haste, new THREE.MeshBasicMaterial({ color: cor })); h.scale.y = altura; h.position.y = altura / 2; return h;
}
function alfinete(cor) {
  const g = new THREE.Group(); g.add(haste(1.1));
  const cab = new THREE.Mesh(new THREE.SphereGeometry(.16, 18, 14), new THREE.MeshLambertMaterial({ color: cor })); cab.position.y = 1.12; g.add(cab);
  return g;
}

function fita(pontos, largura, cor, y) {
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: cor });
  const junta = new THREE.CylinderGeometry(largura / 2, largura / 2, .01, 16);
  for (let i = 0; i < pontos.length - 1; i++) {
    const a = mundo(pontos[i]), b = mundo(pontos[i + 1]), L = a.distanceTo(b); if (L < .01) continue;
    const m = new THREE.Mesh(new THREE.BoxGeometry(L, .01, largura), mat);
    m.position.set((a.x + b.x) / 2, y, (a.z + b.z) / 2); m.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); g.add(m);
    const j = new THREE.Mesh(junta, mat); j.position.set(b.x, y, b.z); g.add(j);
  }
  return g;
}
const linhaRota = (pts, grupo) => { const [b, m] = [.24, .14]; /* linha fina nos dois mapas */ grupo.add(fita(pts, b, 0x1d1f24, TOPO + .02)); grupo.add(fita(pts, m, PLACA, TOPO + .03)); };

// ---------- cena ----------
function criar(ctx) {
  const { mapa } = ctx.dados;
  plano = mapa.estilo === 'plano';
  H = W * mapa.altura / mapa.largura;
  const wrap = document.createElement('div'); wrap.className = 'mapa-wrap';
  const canvas = document.createElement('canvas'); wrap.appendChild(canvas);
  let teste = false; try { teste = localStorage.getItem('cacador-teste') === '1'; } catch {}
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: teste });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.outputEncoding = THREE.sRGBEncoding;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(plano ? 0xe6e8eb : 0xf6edd5); // papel da HQ em volta do pavilhão
  const cam = new THREE.PerspectiveCamera(50, 1, .1, 300);
  const ctl = new THREE.OrbitControls(cam, canvas);
  Object.assign(ctl, { enableDamping: true, maxPolarAngle: 1.25, minDistance: 3, maxDistance: 90, screenSpacePanning: false });
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f96, 1.0));

  const tex = new THREE.TextureLoader().load('data/mapa.jpg', () => (st.sujo = true));
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy(); tex.encoding = THREE.sRGBEncoding;
  const fundo = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tex, color: 0xb8bcc2 }));
  fundo.rotation.x = -Math.PI / 2; fundo.position.y = -.02; scene.add(fundo);
  const shape = new THREE.Shape(mapa.contorno.map(([x, y]) => new THREE.Vector2(x, 1 - y)));
  const ilha = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: .012, bevelEnabled: false }),
    [new THREE.MeshBasicMaterial({ map: tex }), new THREE.MeshLambertMaterial({ color: 0x7c6a58 })]);
  ilha.rotation.x = -Math.PI / 2; ilha.scale.set(W, H, 30); ilha.position.set(-W / 2, 0, H / 2); scene.add(ilha);

  // modo Tudo: um cartão por estande (logo ou número), preso ao chão por uma haste fina
  const porEstande = new Map();
  for (const a of ctx.dados.ativacoes) if (typeof a.estande === 'number' && a.x !== undefined) {
    const k = String(a.estande); if (!porEstande.has(k)) porEstande.set(k, []); porEstande.get(k).push(a);
  }
  const tudo = new THREE.Group(); scene.add(tudo);
  const marcadores = [];
  for (const [n, lista] of Object.entries(mapa.pinos)) {
    if (+n <= 5) continue;
    const ativ = porEstande.get(n) || [], p = mundo(lista[0]);
    const g = new THREE.Group(); g.position.set(p.x, TOPO, p.z);
    let lab;
    if (plano) { lab = etiqueta(n, { fundo: ativ.length ? '#1d1f24' : 'rgba(29,31,36,.55)', escala: .5, prio: ativ.length ? 40 : 20 }); lab.position.y = .05; }
    else { g.add(haste(.55)); lab = cartaoEstande(n, mapa, { f: .042, maxH: .62, prio: ativ.length ? 40 : 20 }); lab.position.y = .85; }
    g.add(lab);
    tudo.add(g);
    marcadores.push({ g, lab, e: { k: n, x: lista[0].x, y: lista[0].y, lista: ativ, nome: (mapa.nomes?.[n]?.nome || '') } });
  }
  // palcos e áreas: totem + nome
  for (const k of plano ? [] : Object.keys(CURTO)) { // no plano o desenho já escreve o nome dos palcos
    const ic = mapa.icones[k]; if (!ic) continue;
    const grande = k === 'palco_thunder' || k === 'palco_omelete', p = mundo(ic);
    const s = etiqueta(CURTO[k], { fundo: grande ? '#c8202f' : 'rgba(29,31,36,.85)', escala: grande ? 1.3 : .85, prio: grande ? 70 : 50 }); s.position.set(p.x, TOPO + (grande ? 2.1 : 1.3), p.z); scene.add(s);
    const tot = new THREE.Mesh(new THREE.CylinderGeometry(grande ? .12 : .06, grande ? .16 : .09, grande ? 1.8 : 1.1, 12), new THREE.MeshLambertMaterial({ color: grande ? 0xc8202f : 0x1d1f24 }));
    tot.position.set(p.x, TOPO + (grande ? .9 : .55), p.z); scene.add(tot);
  }
  // serviços: ícone numa haste fina
  const servicos = new THREE.Group(); servicos.visible = true; scene.add(servicos);
  const iconesServ = [];
  for (const k of Object.keys(SERV)) [].concat(mapa.icones[k] || []).forEach((ic, i) => {
    const p = mundo(ic), g = new THREE.Group(); g.position.set(p.x, TOPO, p.z); if (!plano) g.add(haste(.6, 0x666b73));
    const s = iconeServico(k); s.position.y = plano ? .05 : .75; if (plano) { s.userData.esc.f *= .7; s.userData.esc.maxH *= .7; } g.add(s); servicos.add(g);
    iconesServ.push({ s, tipo: k, id: `${k}-${i}` });
  });
  const pe = mundo(mapa.pinos['2'][0]);
  const ent = etiqueta('Entrada', { fundo: '#ffd400', cor: '#1d1f24', prio: 60, escala: plano ? .7 : 1 }); ent.position.set(pe.x, TOPO + (plano ? .05 : 1), pe.z); scene.add(ent);
  if (!plano) { const pEnt = haste(.85); pEnt.position.set(pe.x, TOPO, pe.z); scene.add(pEnt); }

  const rota = new THREE.Group(), irGrupo = new THREE.Group(), extras = new THREE.Group();
  scene.add(rota, irGrupo, extras);
  st = { wrap, canvas, renderer, scene, cam, ctl, marcadores, tudo, rota, irGrupo, extras, servicos, iconesServ, chao: [ilha, fundo],
    pontos: listarPontos(mapa, ctx.dados.ativacoes), ir: { de: null, para: null, tocando: null },
    raf: 0, sujo: true, anim: null, modo: 'rota', paradas: [], sel: -1, chaveRota: '', chaveExtras: '', d2: plano };
  if (plano) aplicarModoCamera();
  ctl.addEventListener('change', () => (st.sujo = true));
  new ResizeObserver(() => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); st.sujo = true; }).observe(canvas);

  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(); let ini = null;
  canvas.addEventListener('pointerdown', e => { ini = [e.clientX, e.clientY]; st.anim = null; });
  canvas.addEventListener('pointerup', e => {
    if (!ini || Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) > 8) return;
    const perto = (lista, pos, raio) => { let m = null, d = raio; for (const o of lista) { const s = pos(o); if (!s) continue; const dd = Math.hypot(s.x - e.clientX, s.y - e.clientY); if (dd < d) { d = dd; m = o; } } return m; };
    if (st.modo === 'ir') {
      let melhor = perto(st.pontos, q => projetar(mundo(q), .4), 60);
      if (!melhor) {
        const r = canvas.getBoundingClientRect(); v2.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
        ray.setFromCamera(v2, cam); const hit = ray.intersectObjects(st.chao)[0]; if (!hit) return;
        melhor = maisProximo(st.pontos, { x: hit.point.x / W + .5, y: hit.point.z / H + .5 });
      }
      definir(st.ir.tocando || 'para', melhor); return;
    }
    const serv = st.servicos.visible && perto(st.iconesServ.filter(o => o.s.visible), o => projetar(o.s.getWorldPosition(new THREE.Vector3()), 0), 26);
    if (serv) return folhaServico(serv);
    if (st.modo === 'rota') {
      const i = st.paradas.indexOf(perto(st.paradas, p => projetar(p.pos, 1.3), 44));
      if (i >= 0 && i === st.sel) return abrirGrupo(st.paradas[i], st.ctx);
      if (i >= 0) return selecionar(i, false);
    }
    const m = perto(st.marcadores, m => projetar(m.g.position, .85), 18) || perto(st.marcadores.filter(m => m.lab.visible), m => projetar(m.g.position, .85), 40) || perto(st.marcadores, m => projetar(m.g.position, .1), 30);
    if (m) abrirEstande(m.e, st.ctx);
  });
}

function projetar(pos, dy = 1) {
  const v = pos.clone(); v.y += dy; v.project(st.cam);
  if (v.z > 1) return null;
  const r = st.canvas.getBoundingClientRect();
  return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
}
window.__mapaProjetarPonto = id => { const q = st?.pontos.find(q => q.id === id); return q ? projetar(mundo(q), .4) : null; };
window.__mapaPontoVisivel = () => { const r = st.canvas.getBoundingClientRect(), base = st.wrap.querySelector('.mapa-info:not([hidden])')?.getBoundingClientRect().top ?? r.bottom; const cx = (r.left + r.right) / 2, cy = (r.top + 90 + base) / 2; const c = st.pontos.filter(q => q.tipo === 'estande').map(q => ({ q, s: projetar(mundo(q), .4) })).filter(o => o.s && o.s.x > r.left + 20 && o.s.x < r.right - 70 && o.s.y > r.top + 90 && o.s.y < base - 20).sort((a, b) => Math.hypot(a.s.x - cx, a.s.y - cy) - Math.hypot(b.s.x - cx, b.s.y - cy)); return c.length ? { id: c[0].q.id, nome: c[0].q.nome, x: c[0].s.x, y: c[0].s.y } : null; };
window.__mapaProjetar = estande => { const m = st?.marcadores.find(m => m.e.k === String(estande)); return m ? projetar(m.g.position, .85) : null; };

// ---------- rota do dia ----------
function montarRota(ctx) {
  const origem = origemAtual(ctx), est = ctx.store.get();
  const chave = ctx.dia + JSON.stringify(est.status) + JSON.stringify(est.estrelas) + JSON.stringify(origem) + JSON.stringify(est.prefs) + JSON.stringify(est.prioridades || {}) + JSON.stringify(est.filas || {});
  if (chave === st.chaveRota) return; st.chaveRota = chave;
  const itens = roteiroDoDia(ctx), mapa = ctx.dados.mapa;
  st.rota.clear(); st.paradas = [];
  let n = 0; const porK = new Map();
  for (const i of itens) if (i.tipo === 'ativacao') { n++; const a = i.ref; if (a.x === undefined) continue;
    const k = String(a.estande);
    if (!porK.has(k)) { const g = { k, a, itens: [], pos: mundo(a) }; porK.set(k, g); st.paradas.push(g); }
    porK.get(k).itens.push({ n, a }); }
  st.totalParadas = n;
  let pts = [origem ? { x: origem.x, y: origem.y } : mapa.pinos['2'][0]];
  window.__mapaOrigem = origem ? [origem.x, origem.y] : null;
  if (origem) { const pv = mundo(origem), b = boneco(); b.position.set(pv.x, TOPO, pv.z); st.rota.add(b); }
  // a linha mostra um trecho por vez, na ordem da rota (prioridade primeiro): de onde você está até a parada escolhida
  st.inicioRota = pts[0]; st.trecho = new THREE.Group(); st.rota.add(st.trecho);
  if (st.paradas.length) linhaTrecho(0);
  st.paradas.forEach((p, k) => {
    if (plano) { // número da parada, pequeno e no chão; a próxima em amarelo
      const s = etiqueta(String(k + 1), { fundo: k === 0 ? '#ffd400' : '#ffffff', cor: '#1d1f24', escala: k === 0 ? .8 : .6, prio: 80 - Math.min(k, 30) / 100 });
      s.position.set(p.pos.x, TOPO + .06, p.pos.z); st.rota.add(s); p.sprite = s; return;
    }
    const s = /^\d+$/.test(p.k) ? cartaoEstande(p.k, mapa, { destaque: k === 0, prio: 80 - Math.min(k, 30) / 100 }) : etiqueta(CURTO[p.k] || NOME_ICONE[p.k] || p.k, { fundo: k === 0 ? '#ffd400' : '#ffffff', cor: '#1d1f24', escala: 1.3, prio: 80 });
    s.position.set(p.pos.x, TOPO + 1.25, p.pos.z); st.rota.add(s); p.sprite = s;
    const h = haste(1.1); h.position.set(p.pos.x, TOPO, p.pos.z); st.rota.add(h);
  });
  window.__mapaRota = st.paradas.length;
  st.sel = -1; st.sujo = true;
}

// Destaques do dia (convidados) e, na quinta, os lugares do Marvel Day.
function montarExtras(ctx) {
  if (st.chaveExtras === ctx.dia) return; st.chaveExtras = ctx.dia;
  st.extras.clear(); const mapa = ctx.dados.mapa;
  for (const d of destaquesDoDia(ctx.dia, ctx.dados.palcos)) {
    const ic = mapa.icones[d.ponto]; if (!ic) continue; const p = mundo(ic);
    const s = etiqueta(`${d.nome}, ${d.ini}`, { fundo: '#c8202f', escala: plano ? .7 : 1.25, prio: 95 }); s.position.set(p.x, TOPO + (plano ? .08 : 3.1), p.z); st.extras.add(s);
  }
  if (ctx.dia === '03') for (const l of marvel([], []).lugares) {
    const n = l.id.replace('pino-', ''), q = mapa.pinos[n]?.[0]; if (!q) continue; const p = mundo(q);
    const s = etiqueta('Marvel Day', { fundo: '#c8202f', escala: plano ? .6 : .8, prio: 85 }); s.position.set(p.x, TOPO + (plano ? .07 : 2.6), p.z); st.extras.add(s);
    if (!plano) { const h = haste(2.3, 0xc8202f); h.position.set(p.x, TOPO, p.z); st.extras.add(h); }
  }
  st.sujo = true;
}

function linhaTrecho(i) {
  const mapa = st.ctx.dados.mapa, p = st.paradas[i]; if (!p || !st.trecho) return;
  st.trecho.clear();
  const de = i > 0 ? st.paradas[i - 1].a : st.inicioRota, seg = caminho(de, p.a, mapa);
  const pts = mapa.soRua && seg.length > 2 ? seg.slice(1, -1) : seg; // fundo simplificado: liga as portas, na rua
  if (pts.length > 1) linhaRota(pts, st.trecho);
  st.sujo = true;
}

function selecionar(i, voar = true) {
  st.sel = i; linhaTrecho(i); const p = st.paradas[i], info = st.wrap.querySelector('.mapa-info');
  st.paradas.forEach(q => { const e = q.sprite.userData.esc; e.f = plano ? (q === p ? .026 : .017) : q === p ? .07 : .05; e.maxH = plano ? (q === p ? .45 : .3) : q === p ? 1 : .75; q.sprite.userData.prio = q === p ? 92 : 80 - Math.min(st.paradas.indexOf(q), 30) / 100; });
  st.sujo = true;
  const lg = logoDe(p.k, st.ctx.dados.mapa);
  const nome = /^\d+$/.test(p.k) ? `Estande ${p.k}, ${p.a.marca}` : (NOME_ICONE[p.k] || p.k);
  const ordem = p.itens.map(x => x.n);
  info.hidden = false;
  info.innerHTML = `${diasMini(st.ctx)}
    <div class="parada-nav"><button type="button" class="seta" data-ir="-1" aria-label="Parada anterior" ${i === 0 ? 'disabled' : ''}>‹</button>
      <button type="button" class="cont" data-abrir>${lg ? blocoLogo(lg, 'logo mini') : `<span class="n est">${esc(/^\d+$/.test(p.k) ? p.k : '★')}</span>`}
        <span class="txt"><span class="t">${esc(nome)}</span><span class="onde">${p.itens.length > 1 ? `${p.itens.length} ativações · parada ${ordem[0]} de ${st.totalParadas}` : `Parada ${ordem[0]} de ${st.totalParadas}`}</span>
        <span class="onde">${esc(p.itens.length > 1 ? 'Toque para ver todas' : tituloCurto(p.a))}</span></span></button>
      <button type="button" class="seta" data-ir="1" aria-label="Próxima parada" ${i === st.paradas.length - 1 ? 'disabled' : ''}>›</button></div>`;
  info.querySelectorAll('[data-ir]').forEach(b => b.onclick = () => selecionar(Math.max(0, Math.min(st.paradas.length - 1, i + +b.dataset.ir))));
  info.querySelector('[data-abrir]').onclick = () => abrirGrupo(p, st.ctx);
  ligarDias();
  if (voar) focar(p.pos);
}
const diasMini = ctx => `<div class="dias-mini" role="group" aria-label="Dia">${DIAS_BRUNO.map(d => `<button type="button" data-dia="${d}" aria-pressed="${d === ctx.dia}">${NOME_DIA[d]}</button>`).join('')}</div>`;
function ligarDias() { st.wrap.querySelectorAll('.dias-mini [data-dia]').forEach(b => b.onclick = () => { st.ctx.dia = b.dataset.dia; st.sel = -1; render(st.root, st.ctx); }); }

// ---------- folhas (estande, serviço) ----------
function abrirGrupo(p, ctx) {
  if (!/^\d+$/.test(p.k)) return abrirDetalhe(p.a.slug, ctx);
  abrirEstande({ k: p.k, lista: ctx.dados.ativacoes.filter(a => String(a.estande) === p.k), naRota: new Set(p.itens.map(x => x.a.slug)), nome: ctx.dados.mapa.nomes?.[p.k]?.nome }, ctx);
}

function abrirEstande(e, ctx) {
  const s = document.getElementById('sheet'), stt = ctx.store.get().status;
  const marcas = [...new Set(e.lista.map(a => a.marca))].join(', ') || e.nome;
  s.innerHTML = `<article class="detalhe" role="dialog" aria-modal="true" aria-labelledby="est-t"><button type="button" class="fechar" aria-label="Fechar">×</button>
    ${blocoLogo(logoDe(e.k, ctx.dados.mapa))}<div class="marca">Estande ${esc(e.k)}</div><h2 id="est-t">${esc(e.nome || marcas)}</h2>
    ${e.nome && marcas !== e.nome && !e.nome.includes(marcas.slice(0, 6)) ? `<p class="sub marca-est">Marca: ${esc(marcas)}</p>` : ''}
    <p class="sub">${e.lista.length ? `${e.lista.length === 1 ? '1 ativação' : e.lista.length + ' ativações'} neste estande.` : 'Sem ativação cadastrada no site da CCXP.'}</p>
    <div class="lista-est">${e.lista.map(a => `<div class="cartao${stt[a.slug] ? ' ' + stt[a.slug] : ''}">
      <button type="button" class="check" data-feito="${esc(a.slug)}" aria-pressed="${stt[a.slug] === 'feito'}" aria-label="Marcar ${esc(tituloCurto(a))} como feita">${ICONE_CHECK}</button>
      <button type="button" class="abrir" data-slug="${esc(a.slug)}"><div class="t">${esc(tituloCurto(a))}</div>
      <div class="gift${a.brinde ? '' : ' sem'}">${a.brinde ? 'Brinde: ' + esc(a.brinde) : 'Brinde não informado'}</div>
      ${e.naRota?.has(a.slug) ? '<span class="tag quero">Na rota de hoje</span>' : ''}</button></div>`).join('')}</div>
    <div class="lado"><button type="button" class="comochegar">Como chegar</button></div></article>`;
  s.hidden = false;
  s.querySelector('.fechar').onclick = () => { s.hidden = true; };
  s.onclick = ev => { if (ev.target === s) s.hidden = true; };
  s.querySelectorAll('[data-slug]').forEach(b => b.onclick = () => abrirDetalhe(b.dataset.slug, ctx));
  s.querySelectorAll('[data-feito]').forEach(b => b.onclick = () => { const feito = ctx.store.get().status[b.dataset.feito] !== 'feito'; ctx.marcarFeito(b.dataset.feito, feito); abrirEstande(e, ctx); atualizar(ctx); });
  s.querySelector('.comochegar').onclick = () => { s.hidden = true; st.modo = 'ir'; st.ir.para = st.pontos.find(q => q.id === 'pino-' + e.k) || maisProximo(st.pontos, e); render(st.root, ctx); };
}

function folhaServico(o) {
  const ponto = st.pontos.find(q => q.id === o.id) || maisProximo(st.pontos, mundoParaMapa(o.s.getWorldPosition(new THREE.Vector3())));
  const s = document.getElementById('sheet');
  s.innerHTML = `<article class="detalhe" role="dialog" aria-modal="true" aria-labelledby="sv-t"><button type="button" class="fechar" aria-label="Fechar">×</button>
    <div class="marca">Serviço</div><h2 id="sv-t">${esc(ponto?.nome || SERV[o.tipo])}</h2>
    <div class="lado"><button type="button" class="comochegar">Como chegar</button></div></article>`;
  s.hidden = false;
  s.querySelector('.fechar').onclick = () => { s.hidden = true; };
  s.onclick = ev => { if (ev.target === s) s.hidden = true; };
  s.querySelector('.comochegar').onclick = () => { s.hidden = true; st.modo = 'ir'; st.ir.para = ponto; render(st.root, st.ctx); };
}
const mundoParaMapa = v => ({ x: v.x / W + .5, y: v.z / H + .5 });

// ---------- trajeto ----------
function definir(campo, ponto) {
  st.ir[campo] = ponto; st.ir.tocando = null;
  if (campo === 'de') st.ctx.store.setPosicao({ x: ponto.x, y: ponto.y, t: Date.now(), nome: `de ${ponto.nome}` });
  document.getElementById('sheet').hidden = true;
  if (st.modo !== 'ir') { st.ctx.toast('Posição marcada. A rota sai daí.'); render(st.root, st.ctx); return; }
  painelIr(); desenharIr(true); atualizarBotaoOnde();
}

function escolher(campo) {
  const s = document.getElementById('sheet');
  s.innerHTML = `<article class="detalhe escolher" role="dialog" aria-modal="true" aria-labelledby="esc-t"><button type="button" class="fechar" aria-label="Fechar">×</button>
    <h2 id="esc-t">${campo === 'de' ? 'Onde você está?' : 'Para onde vai?'}</h2>
    <input id="busca-ponto" type="search" placeholder="Nº do estande, marca ou palco" autocomplete="off" aria-label="Buscar lugar">
    ${campo === 'para' ? '<div class="perto-ir" role="group" aria-label="O mais perto de você"><button type="button" data-perto="banheiro">🚻 Banheiro</button><button type="button" data-perto="hidratacao">💧 Água</button><button type="button" data-perto="alimentacao">🍴 Comida</button><button type="button" data-perto="brinde">🎁 Brinde</button></div>' : ''}
    <button type="button" class="tocar" data-tocar>Tocar no mapa</button><div class="pontos"></div></article>`;
  s.hidden = false;
  const lista = s.querySelector('.pontos'), inp = s.querySelector('#busca-ponto');
  const desenhar = () => {
    const r = buscarPontos(st.pontos, inp.value);
    lista.innerHTML = [...new Set(r)].slice(0, 80).map(p => `<button type="button" class="ponto" data-id="${p.id}">${esc(p.nome)}</button>`).join('') || '<p class="vazio">Nada com esse nome.</p>';
    lista.querySelectorAll('.ponto').forEach(b => b.onclick = () => definir(campo, st.pontos.find(q => q.id === b.dataset.id)));
  };
  inp.oninput = desenhar; desenhar();
  s.querySelector('.fechar').onclick = () => { s.hidden = true; };
  s.onclick = ev => { if (ev.target === s) s.hidden = true; };
  s.querySelector('[data-tocar]').onclick = () => { s.hidden = true; st.modo = 'ir'; st.ir.tocando = campo; render(st.root, st.ctx); };
  s.querySelectorAll('[data-perto]').forEach(b => b.onclick = () => { s.hidden = true; if (st.modo !== 'ir') { st.modo = 'ir'; render(st.root, st.ctx); } acharPerto(b.dataset.perto); });
  setTimeout(() => inp.focus(), 50);
}

function painelIr() {
  const info = st.wrap.querySelector('.mapa-info'); info.hidden = false;
  const { de, para, tocando } = st.ir;
  if (tocando) {
    info.innerHTML = `<div class="dica forte">Toque no mapa ${tocando === 'de' ? 'onde você está' : 'para onde vai'}. O app escolhe o ponto mais perto.</div><div class="chips-ir"><button type="button" data-cancelar>Cancelar</button></div>`;
    info.querySelector('[data-cancelar]').onclick = () => { st.ir.tocando = null; painelIr(); };
    return;
  }
  // passo a passo: um passo por vez dentro do painel, com o mapa à vista
  const chave = de && para ? de.id + '>' + para.id : '';
  if (st.ir.passo != null && st.ir.passoChave !== chave) st.ir.passo = null;
  if (st.ir.passo != null) {
    const passos = instrucoes(de, para, st.ctx.dados.mapa, st.pontos), k = Math.min(st.ir.passo, passos.length - 1), ult = k === passos.length - 1;
    info.innerHTML = `<div class="passo-card" aria-live="polite"><div class="pp-topo"><span>Passo ${k + 1} de ${passos.length}</span>
        <button type="button" class="link" data-pp-lista>Ver todos</button><button type="button" class="fechar-pp" data-pp-fechar aria-label="Fechar passo a passo">×</button></div>
      <p class="pp-txt">${esc(passos[k])}</p>
      <div class="pp-nav"><button type="button" data-pp-ant ${k ? '' : 'disabled'}>‹ Anterior</button>
        <button type="button" class="forte" ${ult ? 'data-cheguei' : 'data-pp-prox'}>${ult ? 'Cheguei' : 'Próximo ›'}</button></div></div>`;
    info.querySelector('[data-pp-ant]').onclick = () => { st.ir.passo = k - 1; painelIr(); };
    info.querySelector('[data-pp-prox]')?.addEventListener('click', () => { st.ir.passo = k + 1; painelIr(); });
    info.querySelector('[data-cheguei]')?.addEventListener('click', () => { const p = st.ir.para; st.ir.para = null; st.ir.passo = null; definir('de', p); st.ctx.toast('Pronto. Escolha o próximo destino.'); });
    info.querySelector('[data-pp-fechar]').onclick = () => { st.ir.passo = null; painelIr(); enquadrarIr(); };
    info.querySelector('[data-pp-lista]').onclick = () => listaPassos(passos);
    return;
  }
  info.innerHTML = `<div class="trajeto"><div class="campos">
      <div class="campo-l"><button type="button" class="campo" data-campo="de" title="${esc(de ? de.nome : '')}"><i class="pt de" aria-hidden="true"></i><span class="sr">De</span><b>${esc(de ? de.nome : 'Onde você está?')}</b></button></div>
      <div class="campo-l"><button type="button" class="campo" data-campo="para" title="${esc(para ? para.nome : '')}"><i class="pt para" aria-hidden="true"></i><span class="sr">Para</span><b class="${para ? '' : 'vazio'}">${esc(para ? para.nome : 'Toque no mapa ou escolha')}</b></button>
        ${para ? '<button type="button" class="limpar-x" data-limpar aria-label="Limpar destino">×</button>' : ''}</div></div>
      <button type="button" class="inverter" data-inverter aria-label="Inverter De e Para" ${de && para ? '' : 'disabled'}>⇅</button></div>
    ${de && para ? '<button type="button" class="bt-passos" data-passos>Passo a passo</button>' : ''}`;
  info.querySelectorAll('[data-campo]').forEach(b => b.onclick = () => escolher(b.dataset.campo));
  info.querySelector('[data-passos]')?.addEventListener('click', passoAPasso);
  info.querySelector('[data-inverter]')?.addEventListener('click', () => { const { de, para } = st.ir; st.ir.para = de; definir('de', para); });
  info.querySelector('[data-limpar]')?.addEventListener('click', () => { st.ir.para = null; desenharIr(false); painelIr(); });
}

function acharPerto(tipo) {
  const de = st.ir.de; if (!de) return escolher('de');
  if (tipo === 'brinde') {
    const r = brindePerto(de, st.ctx.dados.ativacoes, st.ctx.store.get(), st.ctx.dia, st.pontos);
    if (!r) { st.ctx.toast('Nenhuma ativação com brinde pendente neste dia.'); return; }
    st.ctx.toast(`Brinde: ${r.ativacao.brinde}`); st.ir.para = r.ponto;
  } else st.ir.para = pertoDe(de, tipo, st.pontos);
  painelIr(); desenharIr(true);
}

function passoAPasso() {
  st.ir.passo = 0; st.ir.passoChave = st.ir.de.id + '>' + st.ir.para.id;
  painelIr(); enquadrarIr();
}
function listaPassos(passos) {
  const s = document.getElementById('sheet');
  s.innerHTML = `<article class="detalhe" role="dialog" aria-modal="true" aria-labelledby="pp-t"><button type="button" class="fechar" aria-label="Fechar">×</button>
    <h2 id="pp-t">Passo a passo</h2><ol class="passos">${passos.map(p => `<li>${esc(p)}</li>`).join('')}</ol>
    <p class="aviso">Esquerda e direita contam para quem está andando no sentido do trajeto. Os nomes das ruas são os das placas do pavilhão (Avenidas 1 a 4 e Ruas A a O).</p></article>`;
  s.hidden = false;
  s.querySelector('.fechar').onclick = () => { s.hidden = true; };
  s.onclick = ev => { if (ev.target === s) s.hidden = true; };
}

function desenharIr(voar) {
  st.irGrupo.clear(); window.__mapaIr = 0;
  const { de, para } = st.ir;
  if (de) { const p = mundo(de), b = boneco(); b.position.set(p.x, TOPO, p.z); st.irGrupo.add(b); }
  if (de && para) {
    const m0 = st.ctx.dados.mapa, c0 = caminho(de, para, m0), pts = m0.soRua && c0.length > 2 ? c0.slice(1, -1) : c0; linhaRota(pts, st.irGrupo);
    const p = mundo(para), g = alfinete(PLACA); g.position.set(p.x, TOPO, p.z); st.irGrupo.add(g);
    const c = etiqueta('Chegada', { fundo: '#ffd400', cor: '#1d1f24', escala: plano ? .75 : 1.1, prio: 91 }); c.position.set(p.x, TOPO + (plano ? .9 : 1.55), p.z); st.irGrupo.add(c);
    window.__mapaIr = pts.length;
    if (voar) enquadrarIr();
  }
  st.sujo = true;
}

// ---------- câmera ----------
// Área útil da tela (descontando os controles de cima e o painel de baixo), em fração da altura.
function areaUtil() {
  const r = st.canvas.getBoundingClientRect(), topo = st.wrap.querySelector('.mapa-ctl')?.getBoundingClientRect(), info = st.wrap.querySelector('.mapa-info:not([hidden])')?.getBoundingClientRect();
  const fab = st.wrap.querySelector('.mapa-fab')?.getBoundingClientRect();
  const lateral = info && info.width < r.width * .7; // paisagem: painel fica de lado
  const y0 = topo ? topo.bottom - r.top : 0, y1 = info && !lateral ? info.top - r.top : r.height;
  const x0 = lateral ? info.right - r.left : 0, x1 = fab && fab.height > fab.width ? fab.left - r.left - 4 : r.width; // botões em coluna (retrato) tapam a direita
  return { y0: y0 / r.height, y1: Math.max(y0 + 60, y1) / r.height, x0: x0 / r.width, x1: Math.max(x0 + 60, x1) / r.width };
}

// Câmera que mostra os pontos dados, centrada na área útil. No 2D fica em cima; no retrato, gira o mapa em pé.
function enquadrar(pontos, ja = false, conferir = false) {
  const box = new THREE.Box3().setFromPoints(pontos); const c = box.getCenter(new THREE.Vector3()), tam = box.getSize(new THREE.Vector3());
  const t = Math.tan(st.cam.fov * Math.PI / 360), a = st.cam.aspect, u = areaUtil(), frac = u.y1 - u.y0;
  const retrato = a < 1, girar = st.d2 && retrato && !plano && !st.ctx.dados.mapa.soRua; // fundo simplificado: 2D sem girar (nomes de pé)
  const largura = girar ? tam.z : tam.x, profundidade = girar ? tam.x : tam.z;
  let h = Math.max(6, largura * 1.15 / (2 * t * a), profundidade * 1.2 / (2 * t * frac));
  if (!st.d2) h *= .8;
  const pose = (h) => {
    // desloca o alvo para o centro da área útil (a área livre não é o meio exato da tela)
    const desloc = (.5 - (u.y0 + u.y1) / 2) * 2 * t * h, lado = ((u.x0 + u.x1) / 2 - .5) * 2 * t * a * h;
    if (st.d2) {
      if (girar) { const T = new THREE.Vector3(c.x + desloc, 0, c.z - lado); return { T, P: new THREE.Vector3(T.x + .001, h, T.z) }; }
      const T = new THREE.Vector3(c.x - lado, 0, c.z + desloc); return { T, P: new THREE.Vector3(T.x, h, T.z + .001) };
    }
    const T = new THREE.Vector3(c.x - lado, 0, c.z + desloc * .9); return { T, P: new THREE.Vector3(T.x, h * .8, T.z + h * .62) };
  };
  // com conferir: afasta a câmera até todos os pontos caberem na área livre (entre os controles, o painel e os botões)
  const cabe = ({ P, T }) => {
    const cam = st.cam.clone(); cam.position.copy(P); cam.up.set(0, 1, 0); cam.lookAt(T); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const m = .04;
    return pontos.every(q => { const v = q.clone().project(cam), x = (v.x + 1) / 2, y = (1 - v.y) / 2;
      return v.z < 1 && x >= u.x0 + m && x <= u.x1 - m && y >= u.y0 + m && y <= u.y1 - m; });
  };
  let alvo = pose(Math.min(h, st.ctl.maxDistance * .95));
  if (conferir) for (let k = 0; k < 24 && !cabe(alvo) && h < st.ctl.maxDistance * .95; k++) { h *= 1.1; alvo = pose(Math.min(h, st.ctl.maxDistance * .95)); }
  const { P, T } = alvo;
  if (ja || matchMedia('(prefers-reduced-motion: reduce)').matches) { st.cam.position.copy(P); st.ctl.target.copy(T); st.ctl.update(); st.sujo = true; return; }
  st.anim = { p0: st.cam.position.clone(), t0: st.ctl.target.clone(), P, T, s: performance.now() };
}
// Pontos que o trajeto precisa mostrar: a linha inteira, o boneco e a placa "Chegada" (que ficam no alto).
function pontosIr() {
  const { de, para } = st.ir;
  const pts = caminho(de, para, st.ctx.dados.mapa).map(mundo), a = mundo(de), b = mundo(para);
  return [...pts, a.clone().setY(TOPO + 1.3), b.clone().setY(TOPO + 2.1)];
}
function enquadrarIr(ja = false) {
  const { de: d0, para: p0 } = st.ir;
  // celular em pé: trajeto muito comprido vira um mapa minúsculo; mostra o começo, com letra legível, virado para o destino
  if (!plano && !(st.d2 && st.ctx.dados.mapa.soRua) && st.cam.aspect < 1 && Math.abs(p0.x - d0.x) * W > 16) {
    const lado = Math.sign(p0.x - d0.x) || 1, c = mundo(d0).add(new THREE.Vector3(lado * 6, 0, 0));
    return enquadrar([c.clone().add(new THREE.Vector3(-8, 0, -2.5)), c.clone().add(new THREE.Vector3(8, 0, 2.5))], ja);
  }
  if (plano || (st.d2 && st.ctx.dados.mapa.soRua)) {
    const { de, para } = st.ir, k = caixaLegivel(0), xs = [de.x, para.x];
    if (Math.max(...xs) - Math.min(...xs) > k.meia * 2 * .9) {
      const lado = Math.sign(para.x - de.x) || 1, c = caixaLegivel(de.x + lado * (k.meia * .8));
      return enquadrar([mundo({ x: c.x0, y: c.y0 }), mundo({ x: c.x1, y: c.y1 })], ja);
    }
  }
  enquadrar(pontosIr(), ja, true);
}
function focar(pos) { const r = 3.2; enquadrar([pos.clone().add(new THREE.Vector3(-r, 0, -r * .5)), pos.clone().add(new THREE.Vector3(r, 0, r * .5))]); }
// Caixa (em coordenadas do mapa) que mostra a altura inteira do pavilhão com letra legível, centrada em cx.
function caixaLegivel(cx) {
  const m = st.ctx.dados.mapa, ys = m.contorno.map(p => p[1]), xs = m.contorno.map(p => p[0]);
  const y0 = Math.min(...ys), y1 = Math.max(...ys), u = areaUtil(), r = st.canvas.getBoundingClientRect();
  const larg = (y1 - y0) * H * (r.width * (u.x1 - u.x0)) / (r.height * (u.y1 - u.y0)) / W; // em fração da largura
  const meia = Math.min(larg, Math.max(...xs) - Math.min(...xs)) / 2;
  const c = Math.max(Math.min(...xs) + meia, Math.min(Math.max(...xs) - meia, cx));
  return { x0: c - meia, x1: c + meia, y0, y1, meia };
}
function visaoGeral(ja = false) {
  const m = st.ctx.dados.mapa, xs = m.contorno.map(p => p[0]), ys = m.contorno.map(p => p[1]);
  // 2D de pé (mapa plano, ou fundo simplificado no 2D): mostra a altura toda do pavilhão com letra legível, perto de onde a pessoa está
  if ((plano || (st.d2 && m.soRua)) && st.cam.aspect < 1.6) { const o = origemAtual(st.ctx), p = st.modo === 'rota' && st.paradas[Math.max(0, st.sel)]?.a, k = caixaLegivel(o ? o.x : p ? p.x : .5); return enquadrar([mundo({ x: k.x0, y: k.y0 }), mundo({ x: k.x1, y: k.y1 })], ja); }
  const a = mundo({ x: Math.min(...xs), y: Math.min(...ys) }), b = mundo({ x: Math.max(...xs), y: Math.max(...ys) });
  if (!st.d2 && st.cam.aspect < 1) { const meio = mundo({ x: .5, y: (Math.min(...ys) + Math.max(...ys)) / 2 }); return enquadrar([meio.clone().add(new THREE.Vector3(-8, 0, -2.5)), meio.clone().add(new THREE.Vector3(8, 0, 2.5))], ja); } // celular em pé no 3D: o miolo do pavilhão enche a tela
  enquadrar([a, b], ja);
}
function centralizar() {
  if (st.modo === 'ir' && st.ir.de && st.ir.para) return enquadrarIr();
  const o = origemAtual(st.ctx);
  if (o) return focar(mundo(o));
  if (st.modo === 'rota' && st.paradas[st.sel]) return focar(st.paradas[st.sel].pos);
  visaoGeral();
}
function aplicarModoCamera() {
  const c = st.ctl;
  if (st.d2) { c.enableRotate = false; c.screenSpacePanning = true; c.touches.ONE = THREE.TOUCH.PAN; c.mouseButtons.LEFT = THREE.MOUSE.PAN; }
  else { c.enableRotate = true; c.screenSpacePanning = false; c.touches.ONE = THREE.TOUCH.ROTATE; c.mouseButtons.LEFT = THREE.MOUSE.ROTATE; }
}

function atualizarBotaoOnde() {
  const b = st.wrap.querySelector('[data-t=onde]'); if (!b) return;
  const o = origemAtual(st.ctx), nome = o ? (o.nome || '').replace(/^(de perto de|de|do) /, '') : '';
  b.setAttribute('aria-label', o ? `Onde estou: ${nome}` : 'Marcar onde estou'); b.title = b.getAttribute('aria-label');
  b.classList.toggle('marcado', !!o);
}

function atualizar(ctx) {
  const stt = ctx.store.get().status;
  for (const m of st.marcadores) {
    const fechado = m.e.lista.length && m.e.lista.every(a => stt[a.slug] === 'feito' || stt[a.slug] === 'pular');
    m.lab.material.opacity = fechado ? .45 : 1;
  }
  montarRota(ctx); montarExtras(ctx);
  st.tudo.visible = false; st.rota.visible = st.modo === 'rota'; st.irGrupo.visible = st.modo === 'ir';
  const info = st.wrap.querySelector('.mapa-info');
  if (st.modo === 'ir') { painelIr(); st.sujo = true; return; }
  if (st.sel < 0 || !st.paradas[st.sel]) {
    if (st.paradas.length) selecionar(0, false);
    else { info.hidden = false; info.innerHTML = `${diasMini(ctx)}<div class="dica">Sua lista deste dia está vazia. Toque num estande para ver o que tem lá, ou adicione na <a href="#caca">Caça</a>.</div>`; ligarDias(); }
  }
  atualizarBotaoOnde();
  st.sujo = true;
}

function loop(t) {
  st.raf = requestAnimationFrame(loop); window.__mapaFrames++;
  if (st.anim) {
    const k = Math.min(1, (t - st.anim.s) / 700), e = 1 - (1 - k) ** 3;
    st.cam.position.lerpVectors(st.anim.p0, st.anim.P, e); st.ctl.target.lerpVectors(st.anim.t0, st.anim.T, e);
    if (k >= 1) st.anim = null; st.sujo = true;
  }
  st.ctl.update();
  if (st.sujo) { ajustarEscalas(st.cam, st.canvas.clientHeight || 600); st.renderer.render(st.scene, st.cam); st.sujo = false; }
}

export function pausar() { if (st?.raf) { cancelAnimationFrame(st.raf); st.raf = 0; } }

export function render(root, ctx) {
  if (!window.THREE || !THREE.OrbitControls) { root.innerHTML = '<section data-view="mapa"><p class="vazio">O mapa não abriu neste aparelho. A aba Caça mostra o local de cada ativação.</p></section>'; return; }
  try { if (!st) criar(ctx); } catch (e) { root.innerHTML = '<section data-view="mapa"><p class="vazio">Este celular não conseguiu abrir o mapa. Use a aba Caça.</p></section>'; return; }
  st.ctx = ctx; st.root = root;
  if (!st.ir.de) { const o = origemAtual(ctx); st.ir.de = o ? maisProximo(st.pontos, o) : st.pontos.find(q => q.id === 'pino-2'); }
  let abrirEscolha = null, voarIr = false;
  if (ctx.marcarAqui) { ctx.marcarAqui = false; abrirEscolha = 'de'; }
  if (ctx.irParaPonto) { st.modo = 'ir'; st.ir.para = st.pontos.find(q => q.id === ctx.irParaPonto) || st.ir.para; ctx.irParaPonto = null; voarIr = true; }
  if (ctx.pertoTipo) { st.modo = 'ir'; const t = ctx.pertoTipo; ctx.pertoTipo = null; setTimeout(() => acharPerto(t), 0); }
  if (ctx.irPara) { const a = ctx.dados.porSlug[ctx.irPara]; ctx.irPara = null; if (a?.x !== undefined) { st.modo = 'ir'; st.ir.para = maisProximo(st.pontos, a); voarIr = true; } }
  root.innerHTML = '<section data-view="mapa"></section>';
  root.firstChild.appendChild(st.wrap);
  st.wrap.querySelector('.mapa-ctl')?.remove(); st.wrap.querySelector('.mapa-fab')?.remove();
  st.wrap.insertAdjacentHTML('beforeend', `<div class="mapa-ctl">
      ${st.modo === 'ir' ? '<button type="button" class="mapa-busca voltar" data-m="rota">‹ Voltar à minha rota</button>' : `<button type="button" class="mapa-busca" data-m="ir">${ICONE.busca}<span>Para onde vai?</span></button>`}
      <button type="button" class="ic" data-t="serv" aria-pressed="${st.servicos.visible}" aria-label="Mostrar serviços (banheiro, água, comida)" title="Banheiro, água e comida"><b class="ic-txt">WC</b></button></div>
    <div class="mapa-fab">
      <button type="button" class="fab onde" data-t="onde">${ICONE.pessoa}</button>
 ${plano ? '' : `<button type="button" class="fab txt" data-t="d2" aria-pressed="${st.d2}" aria-label="${st.d2 ? 'Ver em 3D' : 'Ver de cima, em 2D'}">${st.d2 ? '3D' : '2D'}</button>`}
      <button type="button" class="fab" data-t="centro" aria-label="Centralizar" title="Centralizar">${ICONE.centro}</button></div>`);
  if (!st.wrap.querySelector('.mapa-info')) {
    st.wrap.insertAdjacentHTML('beforeend', '<div class="mapa-info" hidden></div>');
    const info = st.wrap.querySelector('.mapa-info');
    new ResizeObserver(() => st.wrap.style.setProperty('--painel', (info.hidden ? 0 : info.offsetHeight) + 'px')).observe(info);
  }
  st.wrap.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { st.modo = b.dataset.m; st.sel = -1; st.ir.tocando = null; render(root, ctx); if (st.modo === 'ir' && !st.ir.para) escolher('para'); });
  st.wrap.querySelector('[data-t=serv]').onclick = ev => { st.servicos.visible = !st.servicos.visible; ev.currentTarget.setAttribute('aria-pressed', st.servicos.visible); st.sujo = true; };
  st.wrap.querySelector('[data-t=onde]').onclick = () => escolher('de');
  const bt2d = st.wrap.querySelector('[data-t=d2]'); if (bt2d) bt2d.onclick = () => { st.d2 = !st.d2; aplicarModoCamera(); render(root, ctx); if (st.modo === 'ir' && st.ir.de && st.ir.para) enquadrarIr(); else visaoGeral(); };
  st.wrap.querySelector('[data-t=centro]').onclick = centralizar;
  if (!st.iniciado) { const w = st.canvas.clientWidth, h = st.canvas.clientHeight; if (w && h) { st.renderer.setSize(w, h, false); st.cam.aspect = w / h; st.cam.updateProjectionMatrix(); } }
  ctx.redesenharMapa = () => atualizar(ctx);
  if (ctx.foco) {
    const a = ctx.dados.porSlug[ctx.foco]; ctx.foco = null;
    st.chaveRota = ''; montarRota(ctx);
    const i = st.paradas.findIndex(p => p.itens.some(x => x.a.slug === a?.slug));
    if (i >= 0) { st.modo = 'rota'; atualizar(ctx); selecionar(i); }
    else if (a?.x !== undefined) { st.modo = 'rota'; atualizar(ctx); focar(mundo(a)); }
    else atualizar(ctx);
  } else atualizar(ctx);
  if (st.modo === 'ir') { desenharIr(voarIr || !st.iniciado); }
  if (!st.iniciado) { st.iniciado = true; if (st.modo === 'rota' && st.paradas[0]) { st.anim = null; const p = st.paradas[0].pos; const r = 3.2; enquadrar([p.clone().add(new THREE.Vector3(-r, 0, -r * .5)), p.clone().add(new THREE.Vector3(r, 0, r * .5))], true); } else if (st.modo === 'ir' && st.ir.de && st.ir.para) enquadrarIr(true); else visaoGeral(true); }
  st.sujo = true;
  if (abrirEscolha) escolher(abrirEscolha);
  if (!st.raf) st.raf = requestAnimationFrame(loop);
}
