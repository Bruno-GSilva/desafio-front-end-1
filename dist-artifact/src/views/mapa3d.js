import { esc, NOME_ICONE, tituloCurto } from '../util.js';
import { abrirDetalhe } from './detalhe.js';

// Pavilhão em 3D: a ilustração oficial é a textura do chão, então tudo fica alinhado por construção.
const W = 48;               // largura do mundo
let H = 15.1;               // altura (definida pela proporção do mapa)
let st = null;              // estado da cena (criado uma vez e reaproveitado)
window.__mapaFrames = 0;

const COR = { pend: 0xe3a62b, quero: 0x3f6b3a, feito: 0xb3261e, nada: 0x9a8a72 };
const PALCOS = ['palco_thunder', 'palco_omelete', 'palco_blast', 'palco_omni', 'guilda', 'magic_market', 'artists_valley', 'ccxp_store', 'ccxplay', 'cosplay_universe', 'fotos_autografos', 'fotos_creators', 'lounge_creators'];
const SERV = { banheiro: 'WC', hidratacao: 'Água', alimentacao: 'Comida', posto_medico: 'Médico', guarda_volumes: 'Guarda-vol.', informacoes: 'Info', bilheteria: 'Credenciais', espaco_familia: 'Família', descompressao: 'Descompressão', acolhimento: 'Acolhimento', achados_perdidos: 'Achados' };
const CURTO = { palco_thunder: 'Thunder', palco_omelete: 'Omelete', palco_blast: 'Blast!', palco_omni: 'Omni', guilda: 'Guilda', magic_market: 'Magic Market', artists_valley: "Artists' Valley", ccxp_store: 'CCXP Store', ccxplay: 'CCXPlay', cosplay_universe: 'Cosplay', fotos_autografos: 'Fotos & Autóg.', fotos_creators: 'F&A Creators', lounge_creators: 'Lounge' };

const mundo = p => new THREE.Vector3((p.x - 0.5) * W, 0, (p.y - 0.5) * H);

function etiqueta(texto, { fundo = '#2b1d14', cor = '#fbf4e2', alto = 64, escala = 1 } = {}) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  g.font = `700 ${alto * 0.62}px "Atkinson Hyperlegible", sans-serif`;
  const w = Math.ceil(g.measureText(texto).width + alto * 0.6);
  c.width = w; c.height = alto;
  g.fillStyle = fundo; const r = alto / 2;
  g.beginPath(); g.moveTo(r, 0); g.arcTo(w, 0, w, alto, r); g.arcTo(w, alto, 0, alto, r); g.arcTo(0, alto, 0, 0, r); g.arcTo(0, 0, w, 0, r); g.fill();
  g.fillStyle = cor; g.font = `700 ${alto * 0.62}px "Atkinson Hyperlegible", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(texto, w / 2, alto * 0.54);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.scale.set(0.42 * escala * w / alto, 0.42 * escala, 1); s.renderOrder = 5;
  return s;
}

function criar(ctx) {
  const { mapa } = ctx.dados;
  H = W * mapa.altura / mapa.largura;
  const wrap = document.createElement('div'); wrap.className = 'mapa-wrap';
  const canvas = document.createElement('canvas'); wrap.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xa9cfe0);
  const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 300);
  const ctl = new THREE.OrbitControls(cam, canvas);
  Object.assign(ctl, { enableDamping: true, maxPolarAngle: 1.25, minDistance: 3, maxDistance: 60, screenSpacePanning: false });
  scene.add(new THREE.HemisphereLight(0xfff6e0, 0x6b5443, 0.9));
  const sol = new THREE.DirectionalLight(0xffffff, 0.55); sol.position.set(-10, 30, 18); scene.add(sol);

  const tex = new THREE.TextureLoader().load('data/mapa.jpg', () => (st.sujo = true));
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy(); tex.encoding = THREE.sRGBEncoding;
  renderer.outputEncoding = THREE.sRGBEncoding;
  // fundo: a ilustração inteira, um pouco apagada (água, montanhas)
  const fundo = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tex, color: 0xc9c2b4 }));
  fundo.rotation.x = -Math.PI / 2; fundo.position.y = -0.02; scene.add(fundo);
  // ilha: contorno extrudado com a ilustração no topo (UV = coordenadas normalizadas)
  const shape = new THREE.Shape(mapa.contorno.map(([x, y]) => new THREE.Vector2(x, 1 - y)));
  const ilhaGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: false });
  const ilha = new THREE.Mesh(ilhaGeo, [new THREE.MeshBasicMaterial({ map: tex }), new THREE.MeshLambertMaterial({ color: 0x8a5a36 })]);
  ilha.rotation.x = -Math.PI / 2; ilha.scale.set(W, H, 30); ilha.position.set(-W / 2, 0, H / 2); scene.add(ilha);
  const TOPO = 0.36;

  // estandes: um marcador por estande, com as ativações dele
  const porEstande = new Map();
  for (const a of ctx.dados.ativacoes) if (a.x !== undefined) {
    const k = String(a.estande); if (!porEstande.has(k)) porEstande.set(k, { k, x: a.x, y: a.y, lista: [] });
    porEstande.get(k).lista.push(a);
  }
  const marcadores = [];
  const geoPino = new THREE.CylinderGeometry(0.16, 0.05, 0.9, 12); geoPino.translate(0, 0.45, 0);
  const geoCabeca = new THREE.SphereGeometry(0.26, 16, 12);
  for (const e of porEstande.values()) {
    const g = new THREE.Group(); const p = mundo(e); g.position.set(p.x, TOPO, p.z);
    const mat = new THREE.MeshLambertMaterial({ color: COR.pend });
    const haste = new THREE.Mesh(geoPino, mat), cab = new THREE.Mesh(geoCabeca, mat); cab.position.y = 1.0;
    g.add(haste, cab);
    const n = /^\d+$/.test(e.k) ? e.k : CURTO[e.k] || e.k;
    const lab = etiqueta(e.lista.length > 1 ? `${n} · ${e.lista.length}` : n, { escala: 0.9 }); lab.position.y = 1.55; g.add(lab);
    g.userData = { estande: e }; haste.userData = cab.userData = { estande: e };
    scene.add(g); marcadores.push({ g, mat, lab, e, alvos: [haste, cab] });
  }
  // palcos e áreas: etiquetas grandes
  const areas = [];
  for (const k of PALCOS) { const ic = mapa.icones[k]; if (!ic || porEstande.has(k)) continue;
    const s = etiqueta(CURTO[k], { fundo: k.startsWith('palco_thunder') || k === 'palco_omelete' ? '#b3261e' : '#3f6b3a', escala: k === 'palco_thunder' || k === 'palco_omelete' ? 1.5 : 1 });
    const p = mundo(ic); s.position.set(p.x, TOPO + 1.2, p.z); scene.add(s); areas.push(s); }
  // serviços (opcional)
  const servicos = new THREE.Group(); servicos.visible = false; scene.add(servicos);
  for (const [k, nome] of Object.entries(SERV)) for (const ic of [].concat(mapa.icones[k] || [])) {
    const s = etiqueta(nome, { fundo: '#2f7fb8', escala: 0.7 }); const p = mundo(ic); s.position.set(p.x, TOPO + 0.5, p.z); servicos.add(s); }

  st = { wrap, canvas, renderer, scene, cam, ctl, marcadores, servicos, raf: 0, sujo: true, anim: null, soPend: false };
  ctl.addEventListener('change', () => (st.sujo = true));
  const ro = new ResizeObserver(() => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); st.sujo = true; });
  ro.observe(canvas);

  // toque: distingue toque de arrasto
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(); let ini = null;
  canvas.addEventListener('pointerdown', e => { ini = [e.clientX, e.clientY]; st.anim = null; });
  canvas.addEventListener('pointerup', e => {
    if (!ini || Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) > 8) return;
    const r = canvas.getBoundingClientRect(); v2.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(v2, cam);
    const alvos = st.marcadores.filter(m => m.g.visible).flatMap(m => m.alvos);
    let hit = ray.intersectObjects(alvos)[0]?.object.userData.estande;
    if (!hit) { // tolerância: o marcador mais perto do toque na tela
      let melhor = null, d = 34;
      for (const m of st.marcadores) { if (!m.g.visible) continue; const s = projetar(m.g.position, 1); const dd = Math.hypot(s.x - e.clientX, s.y - e.clientY); if (dd < d) { d = dd; melhor = m.e; } }
      hit = melhor;
    }
    if (hit) abrirEstande(hit, st.ctx);
  });
  vista('3d', true);
}

function projetar(pos, dy = 1) {
  const v = pos.clone(); v.y += dy; v.project(st.cam);
  const r = st.canvas.getBoundingClientRect();
  return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
}
window.__mapaProjetar = estande => { const m = st?.marcadores.find(m => m.e.k === String(estande)); return m ? projetar(m.g.position, 1) : null; };

function abrirEstande(e, ctx) {
  if (e.lista.length === 1) return abrirDetalhe(e.lista[0].slug, ctx);
  const s = document.getElementById('sheet');
  const nome = /^\d+$/.test(e.k) ? `Estande ${e.k}` : NOME_ICONE[e.k] || e.k;
  const stt = ctx.store.get().status;
  s.innerHTML = `<article class="detalhe" role="dialog" aria-modal="true"><button type="button" class="fechar" aria-label="Fechar">×</button>
    <div class="marca">${esc(e.lista[0].marca)}</div><h2>${esc(nome)}: ${e.lista.length} ativações</h2>
    <div class="lista">${e.lista.map(a => `<button type="button" class="cartao${stt[a.slug] ? ' ' + stt[a.slug] : ''}" data-slug="${esc(a.slug)}"><div class="t">${esc(tituloCurto(a))}</div>
      <span class="brinde${a.brinde ? '' : ' sem'}">${a.brinde ? '🎁 ' + esc(a.brinde) : 'Brinde não informado'}</span></button>`).join('')}</div></article>`;
  s.hidden = false;
  s.querySelector('.fechar').onclick = () => { s.hidden = true; };
  s.onclick = ev => { if (ev.target === s) s.hidden = true; };
  s.querySelectorAll('[data-slug]').forEach(b => b.onclick = () => abrirDetalhe(b.dataset.slug, ctx));
}

function vista(tipo, ja = false, alvo = null) {
  const T = alvo ? alvo.clone() : new THREE.Vector3(0, 0, st.cam.aspect < 1 && tipo !== 'topo' ? -1.5 : 0);
  const P = alvo ? new THREE.Vector3(alvo.x + 1.5, 9, alvo.z + 7)
    : (() => { const retrato = st.cam.aspect < 1; return tipo === 'topo' ? new THREE.Vector3(0, retrato ? 40 : 46, 0.01) : retrato ? new THREE.Vector3(0, 13, 12) : new THREE.Vector3(0, 21, 19); })();
  if (ja || matchMedia('(prefers-reduced-motion: reduce)').matches) { st.cam.position.copy(P); st.ctl.target.copy(T); st.sujo = true; return; }
  st.anim = { p0: st.cam.position.clone(), t0: st.ctl.target.clone(), P, T, s: performance.now() };
}

function atualizarCores(ctx) {
  const stt = ctx.store.get().status;
  for (const m of st.marcadores) {
    const ss = m.e.lista.map(a => stt[a.slug]);
    const todasFeitas = ss.every(s => s === 'feito' || s === 'pular');
    const cor = todasFeitas ? (ss.some(s => s === 'feito') ? COR.feito : COR.nada) : ss.includes('quero') ? COR.quero : COR.pend;
    m.mat.color.setHex(cor);
    m.g.scale.setScalar(todasFeitas ? 0.6 : 1);
    m.g.visible = !(st.soPend && todasFeitas);
  }
  st.sujo = true;
}

function loop(t) {
  st.raf = requestAnimationFrame(loop);
  window.__mapaFrames++;
  if (st.anim) {
    const k = Math.min(1, (t - st.anim.s) / 700), e = 1 - (1 - k) ** 3;
    st.cam.position.lerpVectors(st.anim.p0, st.anim.P, e); st.ctl.target.lerpVectors(st.anim.t0, st.anim.T, e);
    if (k >= 1) st.anim = null; st.sujo = true;
  }
  st.ctl.update();
  if (st.sujo) { st.renderer.render(st.scene, st.cam); st.sujo = false; }
}

export function pausar() { if (st?.raf) { cancelAnimationFrame(st.raf); st.raf = 0; } }

export function render(root, ctx) {
  if (!window.THREE || !THREE.OrbitControls) { root.innerHTML = '<section data-view="mapa"><p class="vazio">O mapa 3D não carregou neste aparelho. A lista na aba Caça mostra o local de cada ativação.</p></section>'; return; }
  try { if (!st) criar(ctx); } catch (e) { root.innerHTML = '<section data-view="mapa"><p class="vazio">Este celular não conseguiu abrir o 3D. Use a aba Caça.</p></section>'; return; }
  st.ctx = ctx;
  root.innerHTML = '<section data-view="mapa"></section>';
  const sec = root.firstChild; sec.appendChild(st.wrap);
  if (!st.wrap.querySelector('.mapa-ctl')) {
    st.wrap.insertAdjacentHTML('beforeend', `<div class="mapa-ctl">
      <button type="button" data-v="topo">Topo</button><button type="button" data-v="3d">3D</button>
      <button type="button" data-t="pend" aria-pressed="false">Só pendentes</button><button type="button" data-t="serv" aria-pressed="false">Serviços</button></div>
      <div class="mapa-legenda"><span><i style="background:#e3a62b"></i>A fazer</span><span><i style="background:#3f6b3a"></i>Quero</span><span><i style="background:#b3261e"></i>Feito</span><span><i style="background:#b3261e;border-radius:50%"></i>Thunder/Omelete</span></div>`);
    st.wrap.querySelectorAll('[data-v]').forEach(b => b.onclick = () => vista(b.dataset.v));
    st.wrap.querySelector('[data-t=pend]').onclick = ev => { st.soPend = !st.soPend; ev.currentTarget.setAttribute('aria-pressed', st.soPend); atualizarCores(st.ctx); };
    st.wrap.querySelector('[data-t=serv]').onclick = ev => { st.servicos.visible = !st.servicos.visible; ev.currentTarget.setAttribute('aria-pressed', st.servicos.visible); st.sujo = true; };
  }
  if (!st.iniciado) { const w = st.canvas.clientWidth, h = st.canvas.clientHeight; if (w && h) { st.renderer.setSize(w, h, false); st.cam.aspect = w / h; st.cam.updateProjectionMatrix(); } vista('3d', true); st.iniciado = true; }
  atualizarCores(ctx);
  ctx.redesenharMapa = () => atualizarCores(ctx);
  if (ctx.foco) {
    const a = ctx.dados.porSlug[ctx.foco]; ctx.foco = null;
    if (a?.x !== undefined) vista('3d', false, mundo(a));
  }
  st.sujo = true;
  if (!st.raf) st.raf = requestAnimationFrame(loop);
}
