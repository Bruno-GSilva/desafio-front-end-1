import { esc, NOME_ICONE, tituloCurto, local, logoDe, blocoLogo } from '../util.js';
import { abrirDetalhe } from './detalhe.js';
import { roteiroDoDia, seletorDia, origemAtual } from './hoje.js';
import { listarPontos, maisProximo, buscarPontos } from '../pontos.js';
import { instrucoes, pertoDe, brindePerto } from '../guia.js';

// Pavilhão em 3D: a ilustração oficial é a textura do chão, então tudo fica alinhado por construção.
// Modo "Rota": a rota do dia desenhada pelos corredores, com as paradas numeradas na mesma ordem da aba Hoje.
// Modo "Tudo": todos os estandes com ativação.
const W = 48;
let H = 15.1;
let st = null;
window.__mapaFrames = 0; window.__mapaRota = 0; window.__mapaIr = 0;

const COR = { pend: 0x1d1f24, quero: 0x0b7a53, feito: 0xc8202f, nada: 0x9aa0a8 };
const PLACA = 0xffd400;
const SERV = { banheiro: 'WC', hidratacao: 'Água', alimentacao: 'Comida', posto_medico: 'Médico', guarda_volumes: 'Guarda-volumes', informacoes: 'Informações', bilheteria: 'Credenciais', espaco_familia: 'Família', descompressao: 'Descompressão', acolhimento: 'Acolhimento', achados_perdidos: 'Achados' };
const CURTO = { palco_thunder: 'Thunder', palco_omelete: 'Omelete', palco_blast: 'Blast!', palco_omni: 'Omni', guilda: 'Guilda', magic_market: 'Magic Market', artists_valley: "Artists' Valley", ccxp_store: 'CCXP Store', ccxplay: 'CCXPlay', cosplay_universe: 'Cosplay', fotos_autografos: 'Fotos e autógrafos', fotos_creators: 'Fotos Creators', lounge_creators: 'Lounge' };
const AREAS = Object.keys(CURTO);
const TOPO = 0.36;

const mundo = p => new THREE.Vector3((p.x - 0.5) * W, 0, (p.y - 0.5) * H);

// Etiquetas com tamanho estável na tela: nunca passam de "maxH" (altura no mundo) nem de "f" (fração da tela).
const ESCALAVEIS = new Set();
function escalavel(s, f, maxH, ratio = 1) { s.userData.esc = { f, maxH, ratio }; ESCALAVEIS.add(s); return s; }
const _v = new THREE.Vector3();
function ajustarEscalas(cam) {
  const k = 2 * Math.tan(cam.fov * Math.PI / 360);
  for (const s of ESCALAVEIS) {
    if (!s.parent) { ESCALAVEIS.delete(s); continue; }
    const { f, maxH, ratio } = s.userData.esc;
    const h = Math.min(maxH, f * cam.position.distanceTo(s.getWorldPosition(_v)) * k);
    s.scale.set(h * ratio, h, 1);
  }
}

function textura(desenhar, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; desenhar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
const FONTE = a => `800 ${a}px Overpass, system-ui, sans-serif`;
const retangulo = (g, w, h, r) => { g.beginPath(); g.moveTo(r, 0); g.arcTo(w, 0, w, h, r); g.arcTo(w, h, 0, h, r); g.arcTo(0, h, 0, 0, r); g.arcTo(0, 0, w, 0, r); g.closePath(); };

function etiqueta(texto, { fundo = '#1d1f24', cor = '#ffffff', escala = 1 } = {}) {
  const alto = 64, g0 = document.createElement('canvas').getContext('2d'); g0.font = FONTE(alto * .56);
  const w = Math.ceil(g0.measureText(texto).width + alto * .6);
  const t = textura((g, w, h) => {
    g.fillStyle = fundo; retangulo(g, w, h, 12); g.fill();
    g.fillStyle = cor; g.font = FONTE(h * .56); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(texto, w / 2, h * .56);
  }, w, alto);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.renderOrder = 5; return escalavel(s, .03 * escala, .42 * escala, w / alto);
}

// Cartão do estande no 3D: logo da marca com o número no canto (igual ao número do desenho).
function cartaoEstande(n, mapa, { destaque = false, f = .055, maxH = .85 } = {}) {
  const l = logoDe(n, mapa);
  if (!l) return etiqueta(String(n), { fundo: destaque ? '#ffd400' : '#ffffff', cor: '#1d1f24', escala: 1.5 });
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
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.renderOrder = 6;
  return escalavel(s, f, maxH, 2);
}

function numero(n, { destaque = false } = {}) {
  const t = textura((g, w, h) => {
    g.fillStyle = '#1d1f24'; g.beginPath(); g.arc(w / 2, h / 2, w / 2, 0, 7); g.fill();
    g.fillStyle = destaque ? '#ffd400' : '#ffffff'; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 9, 0, 7); g.fill();
    g.fillStyle = '#1d1f24'; g.font = FONTE(String(n).length > 1 ? 54 : 62); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, w / 2, h / 2 + 4);
  }, 128, 128);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.renderOrder = 6; return escalavel(s, .05, .78);
}

// Ícones desenhados no canvas (sem depender de emoji do aparelho)
const COR_SERV = { banheiro: '#1f6fb2', hidratacao: '#1597c9', alimentacao: '#d9541e', posto_medico: '#c8202f', guarda_volumes: '#6b4fb3', informacoes: '#1d1f24', bilheteria: '#1d1f24', espaco_familia: '#0b7a53', descompressao: '#0b7a53', acolhimento: '#0b7a53', achados_perdidos: '#666b73' };
function desenharIcone(g, tipo, w) {
  const c = w / 2; g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = w * .07; g.lineCap = g.lineJoin = 'round';
  const txt = (t, k = .36) => { g.font = FONTE(w * k); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, c, c + w * .03); };
  if (tipo === 'banheiro') txt('WC', .34);
  else if (tipo === 'hidratacao') { g.beginPath(); g.moveTo(c, w * .2); g.bezierCurveTo(c + w * .26, w * .5, c + w * .2, w * .78, c, w * .78); g.bezierCurveTo(c - w * .2, w * .78, c - w * .26, w * .5, c, w * .2); g.fill(); }
  else if (tipo === 'alimentacao') { g.beginPath(); g.moveTo(c - w * .14, w * .22); g.lineTo(c - w * .14, w * .78); g.moveTo(c - w * .24, w * .22); g.lineTo(c - w * .24, w * .4); g.quadraticCurveTo(c - w * .14, w * .5, c - w * .04, w * .4); g.lineTo(c - w * .04, w * .22); g.moveTo(c + w * .16, w * .78); g.lineTo(c + w * .16, w * .22); g.quadraticCurveTo(c + w * .3, w * .3, c + w * .26, w * .5); g.lineTo(c + w * .16, w * .5); g.stroke(); }
  else if (tipo === 'posto_medico') { g.fillRect(c - w * .08, w * .24, w * .16, w * .52); g.fillRect(c - w * .26, c - w * .08, w * .52, w * .16); }
  else if (tipo === 'guarda_volumes') { g.strokeRect(c - w * .2, c - w * .04, w * .4, w * .3); g.beginPath(); g.arc(c, c - w * .06, w * .13, Math.PI, 0); g.stroke(); }
  else if (tipo === 'informacoes') txt('i', .5);
  else if (tipo === 'bilheteria') txt('$', .44);
  else txt({ espaco_familia: 'F', descompressao: 'D', acolhimento: 'A', achados_perdidos: '?' }[tipo] || '•', .42);
}
function iconeSprite(tipo, escala = .75) {
  const t = textura((g, w, h) => {
    g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, h / 2, w / 2, 0, 7); g.fill();
    g.fillStyle = COR_SERV[tipo] || '#1d1f24'; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 7, 0, 7); g.fill();
    desenharIcone(g, tipo, w);
  }, 128, 128);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.renderOrder = 6; return escalavel(s, .042, escala);
}
// Bonequinho "você está aqui": cabeça, corpo e um anel no chão.
function boneco() {
  const g = new THREE.Group(), azul = new THREE.MeshLambertMaterial({ color: 0x1f6fb2 }), branco = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide });
  const anel = new THREE.Mesh(new THREE.RingGeometry(.2, .3, 28), new THREE.MeshBasicMaterial({ color: 0x1f6fb2, transparent: true, opacity: .45, side: THREE.DoubleSide }));
  anel.rotation.x = -Math.PI / 2; anel.position.y = .02; g.add(anel);
  const corpo = new THREE.Mesh(new THREE.CylinderGeometry(.09, .12, .26, 16), azul); corpo.position.y = .2; g.add(corpo);
  const ombro = new THREE.Mesh(new THREE.SphereGeometry(.09, 16, 10), azul); ombro.scale.y = .6; ombro.position.y = .33; g.add(ombro);
  const cabeca = new THREE.Mesh(new THREE.SphereGeometry(.085, 18, 14), azul); cabeca.position.y = .46; g.add(cabeca);
  const contorno = new THREE.Mesh(new THREE.SphereGeometry(.1, 18, 14), branco); contorno.position.y = .46; contorno.scale.setScalar(1.0); contorno.renderOrder = -1; g.add(contorno);
  cabeca.renderOrder = 1;
  g.scale.setScalar(1.35);
  return g;
}
const GEO = {};
function pino3d(cor, altura = .9, raio = .2) {
  GEO.haste ??= new THREE.CylinderGeometry(.05, .05, 1, 8);
  GEO.base ??= new THREE.CylinderGeometry(1, 1, .04, 20);
  const g = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ color: cor });
  const h = new THREE.Mesh(GEO.haste, new THREE.MeshLambertMaterial({ color: 0x1d1f24 })); h.scale.y = altura; h.position.y = altura / 2; g.add(h);
  const b = new THREE.Mesh(GEO.base, mat); b.scale.set(raio * 1.2, 1, raio * 1.2); b.position.y = .03; g.add(b);
  return g;
}

function criar(ctx) {
  const { mapa } = ctx.dados;
  H = W * mapa.altura / mapa.largura;
  const wrap = document.createElement('div'); wrap.className = 'mapa-wrap';
  const canvas = document.createElement('canvas'); wrap.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.outputEncoding = THREE.sRGBEncoding;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xb9d8e6);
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

  // estandes (modo Tudo)
  const porEstande = new Map();
  for (const a of ctx.dados.ativacoes) if (a.x !== undefined) {
    const k = String(a.estande); if (!porEstande.has(k)) porEstande.set(k, { k, x: a.x, y: a.y, lista: [] });
    porEstande.get(k).lista.push(a);
  }
  const tudo = new THREE.Group(); scene.add(tudo);
  const geoPino = new THREE.CylinderGeometry(.12, .04, .8, 10); geoPino.translate(0, .4, 0);
  const geoCabeca = new THREE.SphereGeometry(.22, 14, 10);
  const marcadores = [];
  for (const e of porEstande.values()) {
    const g = new THREE.Group(); const p = mundo(e); g.position.set(p.x, TOPO, p.z);
    const mat = new THREE.MeshLambertMaterial({ color: COR.pend });
    const haste = new THREE.Mesh(geoPino, mat), cab = new THREE.Mesh(geoCabeca, mat); cab.position.y = .9; g.add(haste, cab);
    const nome = /^\d+$/.test(e.k) ? e.k : CURTO[e.k] || e.k;
    const lab = /^\d+$/.test(e.k) && logoDe(e.k, mapa) ? cartaoEstande(e.k, mapa, { f: .045, maxH: .7 }) : etiqueta(e.lista.length > 1 ? `${nome} (${e.lista.length})` : nome, { escala: .85 }); lab.position.y = 1.45; g.add(lab);
    haste.userData = cab.userData = { estande: e };
    tudo.add(g); marcadores.push({ g, mat, e, alvos: [haste, cab] });
  }
  // estandes sem ativação: número e nome, para achar qualquer estande
  for (const [n, lista] of Object.entries(mapa.pinos)) {
    if (porEstande.has(n) || +n <= 5) continue;
    const nome = (mapa.nomes?.[n]?.nome || '').replace(/ by .*/, '');
    const curto = nome.length > 16 ? nome.slice(0, 15) + '…' : nome;
    const e = { k: n, x: lista[0].x, y: lista[0].y, lista: [], nome };
    const g = new THREE.Group(); const p = mundo(e); g.position.set(p.x, TOPO, p.z);
    const lab = logoDe(n, mapa) ? cartaoEstande(n, mapa, { f: .04, maxH: .6 }) : etiqueta(`${n} ${curto}`, { fundo: 'rgba(255,255,255,.92)', cor: '#1d1f24', escala: .7 }); lab.position.y = .5; g.add(lab);
    tudo.add(g); marcadores.push({ g, mat: null, e, alvos: [] });
  }
  // áreas e palcos (sempre visíveis)
  for (const k of AREAS) {
    const ic = mapa.icones[k]; if (!ic) continue;
    const grande = k === 'palco_thunder' || k === 'palco_omelete';
    const s = etiqueta(CURTO[k], { fundo: grande ? '#c8202f' : 'rgba(29,31,36,.82)', escala: grande ? 1.35 : .85 });
    const p = mundo(ic); s.position.set(p.x, TOPO + (grande ? 2.3 : 1.5), p.z); scene.add(s);
    const tot = new THREE.Mesh(new THREE.CylinderGeometry(grande ? .16 : .1, grande ? .22 : .14, grande ? 1.9 : 1.2, 12), new THREE.MeshLambertMaterial({ color: grande ? 0xc8202f : 0x1d1f24 }));
    tot.position.set(p.x, TOPO + (grande ? .95 : .6), p.z); scene.add(tot);
  }
  // serviços: pino 3D com ícone
  const servicos = new THREE.Group(); servicos.visible = true; scene.add(servicos);
  for (const k of Object.keys(SERV)) for (const ic of [].concat(mapa.icones[k] || [])) {
    const p = mundo(ic), g = pino3d(new THREE.Color(COR_SERV[k] || '#1d1f24'), .75, .22); g.position.set(p.x, TOPO, p.z);
    const s = iconeSprite(k, .62); s.position.y = 1.0; g.add(s); servicos.add(g);
  }
  const pe = mundo(mapa.pinos['2'][0]), pEnt = pino3d(0xffd400, 1.1, .3); pEnt.position.set(pe.x, TOPO, pe.z); scene.add(pEnt);
  const ent = etiqueta('Entrada', { fundo: '#ffd400', cor: '#1d1f24' }); ent.position.set(pe.x, TOPO + 1.4, pe.z); scene.add(ent);

  const rota = new THREE.Group(); scene.add(rota);
  st = { wrap, canvas, renderer, scene, cam, ctl, marcadores, tudo, rota, servicos, chao: [ilha, fundo], pontos: listarPontos(mapa, ctx.dados.ativacoes), ir: { de: null, para: null, tocando: null }, irGrupo: new THREE.Group(), raf: 0, sujo: true, anim: null, modo: 'rota', paradas: [], sel: -1, chaveRota: '' };
  scene.add(st.irGrupo);
  ctl.addEventListener('change', () => (st.sujo = true));
  new ResizeObserver(() => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); st.sujo = true; }).observe(canvas);

  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(); let ini = null;
  canvas.addEventListener('pointerdown', e => { ini = [e.clientX, e.clientY]; st.anim = null; });
  canvas.addEventListener('pointerup', e => {
    if (!ini || Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) > 8) return;
    if (st.modo === 'ir') {
      let melhor = null, d = 60;
      for (const q of st.pontos) { const sp = projetar(mundo(q), .4); const dd = Math.hypot(sp.x - e.clientX, sp.y - e.clientY); if (dd < d) { d = dd; melhor = q; } }
      if (!melhor) {
        const r = canvas.getBoundingClientRect(); v2.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
        ray.setFromCamera(v2, cam); const hit = ray.intersectObjects(st.chao)[0]; if (!hit) return;
        melhor = maisProximo(st.pontos, { x: hit.point.x / W + .5, y: hit.point.z / H + .5 });
      }
      definir(st.ir.tocando || 'para', melhor); return;
    }
    if (st.modo === 'rota') {
      let melhor = -1, d = 40;
      st.paradas.forEach((p, i) => { const s = projetar(p.pos, 1.3); const dd = Math.hypot(s.x - e.clientX, s.y - e.clientY); if (dd < d) { d = dd; melhor = i; } });
      if (melhor >= 0) selecionar(melhor, false);
      return;
    }
    const r = canvas.getBoundingClientRect(); v2.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(v2, cam);
    let hit = ray.intersectObjects(st.marcadores.filter(m => m.g.visible).flatMap(m => m.alvos))[0]?.object.userData.estande;
    if (!hit) {
      let melhor = null, d = 34;
      for (const m of st.marcadores) { if (!m.g.visible) continue; const s = projetar(m.g.position, 1); const dd = Math.hypot(s.x - e.clientX, s.y - e.clientY); if (dd < d) { d = dd; melhor = m.e; } }
      hit = melhor;
    }
    if (hit) abrirEstande(hit, st.ctx);
  });
}

// Caminho pelos corredores: sai para o corredor horizontal mais próximo, cruza por uma rua com letra e entra no destino.
function caminho(a, b, mapa) {
  const yh = p => mapa.ruasH.reduce((m, r) => Math.abs(r.y - p.y) < Math.abs(m - p.y) ? r.y : m, mapa.ruasH[0].y);
  const ya = yh(a), yb = yh(b);
  if (ya === yb) return [a, { x: a.x, y: ya }, { x: b.x, y: ya }, b];
  const xm = (a.x + b.x) / 2;
  const xv = mapa.ruasV.reduce((m, r) => Math.abs(r.x - xm) < Math.abs(m - xm) ? r.x : m, mapa.ruasV[0].x);
  return [a, { x: a.x, y: ya }, { x: xv, y: ya }, { x: xv, y: yb }, { x: b.x, y: yb }, b];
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

function montarRota(ctx) {
  const origem = origemAtual(ctx);
  const chave = ctx.dia + JSON.stringify(ctx.store.get().status) + JSON.stringify(ctx.store.get().estrelas) + JSON.stringify(origem);
  if (chave === st.chaveRota) return; st.chaveRota = chave;
  const itens = roteiroDoDia(ctx);
  st.rota.clear(); st.paradas = [];
  let n = 0;
  const porK = new Map();
  for (const i of itens) if (i.tipo === 'ativacao') { n++; const a = i.ref; if (a.x === undefined) continue;
    const k = String(a.estande);
    if (!porK.has(k)) { const g = { k, a, itens: [], pos: mundo(a) }; porK.set(k, g); st.paradas.push(g); }
    porK.get(k).itens.push({ n, a }); }
  const mapa = ctx.dados.mapa;
  let pts = [origem ? { x: origem.x, y: origem.y } : mapa.pinos['2'][0]];
  window.__mapaOrigem = origem ? [origem.x, origem.y] : null;
  if (origem) {
    const pv = mundo(origem);
    const b = boneco(); b.position.set(pv.x, TOPO, pv.z); st.rota.add(b);
  }
  for (const p of st.paradas) pts = pts.concat(caminho(pts[pts.length - 1], p.a, mapa).slice(1));
  if (st.paradas.length) { st.rota.add(fita(pts, .5, 0x1d1f24, TOPO + .02)); st.rota.add(fita(pts, .3, PLACA, TOPO + .03)); }
  st.paradas.forEach((p, k) => {
    const s = /^\d+$/.test(p.k) ? cartaoEstande(p.k, mapa, { destaque: k === 0 }) : etiqueta(CURTO[p.k] || p.k, { fundo: k === 0 ? '#ffd400' : '#ffffff', cor: '#1d1f24', escala: 1.5 }); s.position.set(p.pos.x, TOPO + 1.3, p.pos.z); st.rota.add(s); p.sprite = s;
    const haste = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1.1, 6), new THREE.MeshBasicMaterial({ color: 0x1d1f24 }));
    haste.position.set(p.pos.x, TOPO + .55, p.pos.z); st.rota.add(haste);
  });
  window.__mapaRota = st.paradas.length;
  st.sel = -1; st.sujo = true;
}

function projetar(pos, dy = 1) {
  const v = pos.clone(); v.y += dy; v.project(st.cam);
  const r = st.canvas.getBoundingClientRect();
  return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
}
window.__mapaProjetarPonto = id => { const q = st?.pontos.find(q => q.id === id); return q ? projetar(mundo(q), .4) : null; };
window.__mapaPontoVisivel = () => { const r = st.canvas.getBoundingClientRect(), base = st.wrap.querySelector('.mapa-info:not([hidden])')?.getBoundingClientRect().top ?? r.bottom; const cx = (r.left + r.right) / 2, cy = (r.top + 120 + base) / 2; const c = st.pontos.filter(q => q.tipo === 'estande').map(q => ({ q, s: projetar(mundo(q), .4) })).filter(o => o.s.x > r.left + 20 && o.s.x < r.right - 20 && o.s.y > r.top + 120 && o.s.y < base - 20).sort((a, b) => Math.hypot(a.s.x - cx, a.s.y - cy) - Math.hypot(b.s.x - cx, b.s.y - cy)); return c.length ? { id: c[0].q.id, nome: c[0].q.nome, x: c[0].s.x, y: c[0].s.y } : null; };
window.__mapaProjetar = estande => { const m = st?.marcadores.find(m => m.e.k === String(estande)); return m ? projetar(m.g.position, 1) : null; };

function abrirGrupo(p, ctx) {
  const todas = ctx.dados.ativacoes.filter(a => String(a.estande) === p.k);
  const naRota = new Set(p.itens.map(x => x.a.slug));
  abrirEstande({ k: p.k, lista: todas, naRota, nome: ctx.dados.mapa.nomes?.[p.k]?.nome }, ctx, true);
}

function abrirEstande(e, ctx, sempreLista = true) {
  if (e.lista.length === 1 && !sempreLista) return abrirDetalhe(e.lista[0].slug, ctx);
  if (!e.lista.length) {
    const s = document.getElementById('sheet');
    s.innerHTML = `<article class="detalhe" role="dialog" aria-modal="true"><button type="button" class="fechar" aria-label="Fechar">×</button>
      ${blocoLogo(logoDe(e.k, ctx.dados.mapa))}<div class="marca">Estande ${esc(e.k)}</div><h2>${esc(e.nome)}</h2><p class="sub">Sem ativação cadastrada no site da CCXP.</p>
      <button type="button" class="comochegar">Como chegar</button></article>`;
    s.hidden = false;
    s.querySelector('.fechar').onclick = () => { s.hidden = true; };
    s.onclick = ev => { if (ev.target === s) s.hidden = true; };
    s.querySelector('.comochegar').onclick = () => { s.hidden = true; st.modo = 'ir'; st.ir.para = st.pontos.find(q => q.id === 'pino-' + e.k); render(st.root, ctx); };
    return;
  }
  const s = document.getElementById('sheet');
  const nome = /^\d+$/.test(e.k) ? `Estande ${e.k}` : NOME_ICONE[e.k] || e.k;
  const stt = ctx.store.get().status;
  s.innerHTML = `<article class="detalhe" role="dialog" aria-modal="true"><button type="button" class="fechar" aria-label="Fechar">×</button>
    ${blocoLogo(logoDe(e.k, ctx.dados.mapa))}<div class="marca">${esc(nome)}</div><h2>${esc([...new Set(e.lista.map(a => a.marca))].join(', '))}</h2>
    <p class="sub">${e.lista.length === 1 ? '1 ativação' : e.lista.length + ' ativações'} neste estande. Toque numa para ver como participar.</p>
    <div>${e.lista.map(a => `<div class="cartao${stt[a.slug] ? ' ' + stt[a.slug] : ''}"><span></span><button type="button" class="abrir" data-slug="${esc(a.slug)}"><div class="t">${esc(tituloCurto(a))}</div>
      <div class="gift${a.brinde ? '' : ' sem'}">${a.brinde ? 'Brinde: ' + esc(a.brinde) : 'Brinde não informado'}</div>
      ${e.naRota?.has(a.slug) ? '<span class="tag quero">Na rota de hoje</span>' : ''}${stt[a.slug] === 'feito' ? '<span class="tag">Feita</span>' : ''}</button></div>`).join('')}</div>
    <div class="lado"><button type="button" class="comochegar">Como chegar</button></div></article>`;
  s.hidden = false;
  s.querySelector('.fechar').onclick = () => { s.hidden = true; };
  s.onclick = ev => { if (ev.target === s) s.hidden = true; };
  s.querySelectorAll('[data-slug]').forEach(b => b.onclick = () => abrirDetalhe(b.dataset.slug, ctx));
  s.querySelector('.comochegar').onclick = () => { s.hidden = true; st.modo = 'ir'; st.ir.para = st.pontos.find(q => q.id === 'pino-' + e.k || q.id === e.k) || maisProximo(st.pontos, e.lista[0]); render(st.root, ctx); };
}

// ---- Trajeto: de um ponto do mapa até outro ----
function definir(campo, ponto) {
  st.ir[campo] = ponto; st.ir.tocando = null;
  if (campo === 'de') st.ctx.store.setPosicao({ x: ponto.x, y: ponto.y, t: Date.now(), nome: `de ${ponto.nome}` });
  document.getElementById('sheet').hidden = true;
  if (st.modo !== 'ir') { st.ctx.toast('Posição marcada. A rota sai daí.'); render(st.root, st.ctx); return; }
  desenharIr(true); painelIr();
}

function escolher(campo) {
  const s = document.getElementById('sheet');
  s.innerHTML = `<article class="detalhe escolher" role="dialog" aria-modal="true" aria-labelledby="esc-t"><button type="button" class="fechar" aria-label="Fechar">×</button>
    <h2 id="esc-t">${campo === 'de' ? 'Onde você está?' : 'Para onde vai?'}</h2>
    <input id="busca-ponto" type="search" placeholder="Estande, marca, palco, banheiro…" autocomplete="off" aria-label="Buscar lugar">
    <button type="button" class="tocar" data-tocar>Tocar no mapa</button><div class="pontos"></div></article>`;
  s.hidden = false;
  const lista = s.querySelector('.pontos'), inp = s.querySelector('#busca-ponto');
  const desenhar = () => { lista.innerHTML = buscarPontos(st.pontos, inp.value).slice(0, 60).map(q => `<button type="button" class="ponto" data-id="${q.id}">${esc(q.nome)}</button>`).join('') || '<p class="vazio">Nada com esse nome.</p>';
    lista.querySelectorAll('.ponto').forEach(b => b.onclick = () => definir(campo, st.pontos.find(q => q.id === b.dataset.id))); };
  inp.oninput = desenhar; desenhar();
  s.querySelector('.fechar').onclick = () => { s.hidden = true; };
  s.onclick = ev => { if (ev.target === s) s.hidden = true; };
  s.querySelector('[data-tocar]').onclick = () => { s.hidden = true; st.ir.tocando = campo; painelIr(); };
  setTimeout(() => inp.focus(), 50);
}

function painelIr() {
  const info = st.wrap.querySelector('.mapa-info'); info.hidden = false;
  const { de, para, tocando } = st.ir;
  info.innerHTML = tocando ? `<div class="t">Toque no mapa ${tocando === 'de' ? 'onde você está' : 'para onde vai'}. O app escolhe o ponto mais perto.</div><div class="nav2"><button type="button" data-cancelar>Cancelar</button></div>`
    : `<div class="trajeto"><button type="button" class="campo" data-campo="de"><span>De</span>${esc(de ? de.nome : 'Escolher')}</button>
       <button type="button" class="campo" data-campo="para"><span>Para</span>${esc(para ? para.nome : 'Escolher')}</button>
       <div class="perto mini" role="group" aria-label="Achar perto"><button type="button" data-perto="banheiro">Banheiro</button><button type="button" data-perto="hidratacao">Água</button><button type="button" data-perto="alimentacao">Comida</button><button type="button" data-perto="brinde">Brinde</button></div>
       ${de && para ? `<div class="acoes-ir"><button type="button" class="forte" data-passos>Passo a passo</button><button type="button" data-cheguei>Cheguei</button><button type="button" data-inverter aria-label="Inverter De e Para" title="Inverter">⇅</button><button type="button" data-limpar>Limpar</button></div>`
         : '<div class="dica">Toque no mapa onde quer ir, ou use os atalhos acima.</div>'}</div>`;
  info.querySelector('[data-cancelar]')?.addEventListener('click', () => { st.ir.tocando = null; painelIr(); });
  info.querySelectorAll('[data-campo]').forEach(b => b.onclick = () => escolher(b.dataset.campo));
  info.querySelectorAll('[data-perto]').forEach(b => b.onclick = () => acharPerto(b.dataset.perto));
  info.querySelector('[data-passos]')?.addEventListener('click', passoAPasso);
  info.querySelector('[data-cheguei]')?.addEventListener('click', () => { const p = st.ir.para; st.ir.para = null; definir('de', p); st.ctx.toast('Pronto. Escolha o próximo destino.'); });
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
  desenharIr(true); painelIr();
}

function passoAPasso() {
  const { de, para } = st.ir, s = document.getElementById('sheet');
  const passos = instrucoes(de, para, st.ctx.dados.mapa, st.pontos);
  s.innerHTML = `<article class="detalhe" role="dialog" aria-modal="true" aria-labelledby="pp-t"><button type="button" class="fechar" aria-label="Fechar">×</button>
    <h2 id="pp-t">Passo a passo</h2><ol class="passos">${passos.map(p => `<li>${esc(p)}</li>`).join('')}</ol>
    <p class="aviso">As placas de rua do pavilhão (Rua 1 a 4, Epic Street e Ruas A a O) seguem o mapa oficial.</p></article>`;
  s.hidden = false;
  s.querySelector('.fechar').onclick = () => { s.hidden = true; };
  s.onclick = ev => { if (ev.target === s) s.hidden = true; };
}

function desenharIr(voar) {
  st.irGrupo.clear(); window.__mapaIr = 0;
  const { de, para } = st.ir;
  if (de) { const p = mundo(de), b = boneco(); b.position.set(p.x, TOPO, p.z); st.irGrupo.add(b); }
  if (de && para) {
    const pts = caminho(de, para, st.ctx.dados.mapa);
    st.irGrupo.add(fita(pts, .5, 0x1d1f24, TOPO + .02)); st.irGrupo.add(fita(pts, .3, PLACA, TOPO + .03));
    const p = mundo(para), g = pino3d(0x1d1f24, 1.1, .18); g.position.set(p.x, TOPO, p.z);
    const cab = new THREE.Mesh(new THREE.SphereGeometry(.2, 18, 14), new THREE.MeshLambertMaterial({ color: 0xffd400 })); cab.position.y = 1.15; g.add(cab); st.irGrupo.add(g);
    const c = etiqueta('Chegada', { fundo: '#ffd400', cor: '#1d1f24', escala: 1.1 }); c.position.set(p.x, TOPO + 1.6, p.z); st.irGrupo.add(c);
    window.__mapaIr = pts.length;
    if (voar) {
      const a = mundo(de), b = mundo(para), meio = a.clone().add(b).multiplyScalar(.5), t = Math.tan(25 * Math.PI / 180);
      const h = Math.max(7, Math.abs(a.x - b.x) / (2 * t * st.cam.aspect) * 1.25, Math.abs(a.z - b.z) / (2 * t) * 1.6);
      const alvo = meio.clone(); alvo.z += h * .12; // o painel de baixo cobre parte da tela
      st.anim = { p0: st.cam.position.clone(), t0: st.ctl.target.clone(), P: new THREE.Vector3(alvo.x, h * .78, alvo.z + h * .62), T: alvo, s: performance.now() };
    }  }
  st.sujo = true;
}

function vista(tipo, ja = false, alvo = null) {
  const retrato = st.cam.aspect < 1;
  const T = alvo ? alvo.clone() : new THREE.Vector3(0, 0, retrato && tipo !== 'topo' ? -1.5 : 0);
  const P = alvo ? new THREE.Vector3(alvo.x + 1.2, 8, alvo.z + 6.5)
    : tipo === 'topo' ? new THREE.Vector3(0, retrato ? 40 : 46, .01) : retrato ? new THREE.Vector3(0, 13, 12) : new THREE.Vector3(0, 21, 19);
  if (ja || matchMedia('(prefers-reduced-motion: reduce)').matches) { st.cam.position.copy(P); st.ctl.target.copy(T); st.sujo = true; return; }
  st.anim = { p0: st.cam.position.clone(), t0: st.ctl.target.clone(), P, T, s: performance.now() };
}

function selecionar(i, voar = true) {
  st.sel = i; const p = st.paradas[i], info = st.wrap.querySelector('.mapa-info');
  if (!p) { info.hidden = true; return; }
  st.paradas.forEach(q => { const e = q.sprite.userData.esc; e.f = q === p ? .075 : .05; e.maxH = q === p ? 1.1 : .75; }); st.sujo = true;
  info.hidden = false;
  const nomeEst = /^\d+$/.test(p.k) ? `Estande ${p.k}` : (NOME_ICONE[p.k] || p.k);
  const ordem = p.itens.map(x => x.n), ativ = p.itens.length > 1 ? `${p.itens.length} ativações nesta rota` : tituloCurto(p.a);
  const lg = logoDe(p.k, st.ctx.dados.mapa);
  info.innerHTML = `${lg ? blocoLogo(lg, 'logo mini') : `<span class="n est">${esc(/^\d+$/.test(p.k) ? p.k : '★')}</span>`}<div><div class="t">${esc(nomeEst)}, ${esc(p.a.marca)}</div><div class="onde">Parada ${ordem.join(', ')} da rota. ${esc(ativ)}</div></div>
    <div class="nav2"><button type="button" data-ir="-1" aria-label="Parada anterior" ${i === 0 ? 'disabled' : ''}>‹</button><button type="button" data-abrir>Abrir</button><button type="button" data-ir="1" aria-label="Próxima parada" ${i === st.paradas.length - 1 ? 'disabled' : ''}>›</button></div>`;
  info.querySelectorAll('[data-ir]').forEach(b => b.onclick = () => selecionar(Math.max(0, Math.min(st.paradas.length - 1, i + +b.dataset.ir))));
  info.querySelector('[data-abrir]').onclick = () => abrirGrupo(p, st.ctx);
  if (voar) vista('3d', false, p.pos);
}

function atualizar(ctx) {
  const stt = ctx.store.get().status;
  for (const m of st.marcadores) {
    if (!m.mat) continue;
    const ss = m.e.lista.map(a => stt[a.slug]);
    const fechado = ss.every(s => s === 'feito' || s === 'pular');
    if (!m.mat) continue;
    m.mat.color.setHex(fechado ? (ss.includes('feito') ? COR.feito : COR.nada) : ss.includes('quero') ? COR.quero : COR.pend);
    m.g.scale.setScalar(fechado ? .6 : 1);
  }
  montarRota(ctx);
  st.tudo.visible = st.modo === 'tudo'; st.rota.visible = st.modo === 'rota'; st.irGrupo.visible = st.modo === 'ir';
  const info = st.wrap.querySelector('.mapa-info');
  if (st.modo === 'ir') { painelIr(); st.sujo = true; return; }
  if (st.modo !== 'rota') info.hidden = true;
  else if (st.sel < 0) {
    if (st.paradas.length) selecionar(0, false);
    else { info.hidden = false; info.innerHTML = '<div class="onde">Nenhuma parada pendente neste dia.</div>'; }
  }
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
  if (st.sujo) { ajustarEscalas(st.cam); st.renderer.render(st.scene, st.cam); st.sujo = false; }
}

export function pausar() { if (st?.raf) { cancelAnimationFrame(st.raf); st.raf = 0; } }

export function render(root, ctx) {
  if (!window.THREE || !THREE.OrbitControls) { root.innerHTML = '<section data-view="mapa"><p class="vazio">O mapa 3D não abriu neste aparelho. A aba Caça mostra o local de cada ativação.</p></section>'; return; }
  try { if (!st) criar(ctx); } catch (e) { root.innerHTML = '<section data-view="mapa"><p class="vazio">Este celular não conseguiu abrir o 3D. Use a aba Caça.</p></section>'; return; }
  st.ctx = ctx; st.root = root;
  if (!st.ir.de) { const o = origemAtual(ctx); st.ir.de = o ? maisProximo(st.pontos, o) : st.pontos.find(q => q.id === 'pino-2'); }
  let abrirEscolha = null;
  if (ctx.marcarAqui) { ctx.marcarAqui = false; abrirEscolha = 'de'; }
  if (ctx.irParaPonto) { st.modo = 'ir'; st.ir.para = st.pontos.find(q => q.id === ctx.irParaPonto) || st.ir.para; ctx.irParaPonto = null; }
  if (ctx.pertoTipo) { st.modo = 'ir'; const t = ctx.pertoTipo; ctx.pertoTipo = null; setTimeout(() => acharPerto(t), 0); }
  if (ctx.irPara) { const a = ctx.dados.porSlug[ctx.irPara]; ctx.irPara = null; if (a?.x !== undefined) { st.modo = 'ir'; st.ir.para = maisProximo(st.pontos, a); } }
  root.innerHTML = '<section data-view="mapa"></section>';
  root.firstChild.appendChild(st.wrap);
  st.wrap.querySelector('.mapa-ctl')?.remove();
  st.wrap.insertAdjacentHTML('beforeend', `<div class="mapa-ctl">
      <div class="seg" role="group" aria-label="Mostrar"><button type="button" data-m="rota" aria-pressed="${st.modo === 'rota'}">Rota</button><button type="button" data-m="ir" aria-pressed="${st.modo === 'ir'}">Trajeto</button><button type="button" data-m="tudo" aria-pressed="${st.modo === 'tudo'}">Tudo</button></div>
      <button type="button" class="solo onde" data-t="onde" aria-label="Marcar onde estou">${esc(origemAtual(ctx) ? 'Estou: ' + (origemAtual(ctx).nome || '').replace(/^(de perto de|de|do) /, '').replace(/^Estande /, '') : 'Onde estou?')}</button>
      <div class="dir"><button type="button" class="solo" data-t="serv" aria-pressed="${st.servicos.visible}">Serviços</button><button type="button" class="solo" data-t="topo">Topo</button></div>
      ${st.modo === 'rota' ? seletorDia(ctx.dia).replace('class="seg"', 'class="seg dias"') : ''}</div>`);
  if (!st.wrap.querySelector('.mapa-info')) st.wrap.insertAdjacentHTML('beforeend', '<div class="mapa-info" hidden></div>');
  st.wrap.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { st.modo = b.dataset.m; st.sel = -1; render(root, ctx); });
  st.wrap.querySelectorAll('.dias [data-dia]').forEach(b => b.onclick = () => { ctx.dia = b.dataset.dia; render(root, ctx); vista('3d'); });
  st.wrap.querySelector('[data-t=serv]').onclick = ev => { st.servicos.visible = !st.servicos.visible; ev.currentTarget.setAttribute('aria-pressed', st.servicos.visible); st.sujo = true; };
  st.wrap.querySelector('[data-t=onde]').onclick = () => escolher('de');
  st.wrap.querySelector('[data-t=topo]').onclick = () => { st.topo = !st.topo; vista(st.topo ? 'topo' : '3d'); };
  if (!st.iniciado) { const w = st.canvas.clientWidth, h = st.canvas.clientHeight; if (w && h) { st.renderer.setSize(w, h, false); st.cam.aspect = w / h; st.cam.updateProjectionMatrix(); } vista('3d', true); st.iniciado = true; }
  ctx.redesenharMapa = () => atualizar(ctx);
  if (st.modo === 'ir') { atualizar(ctx); desenharIr(true); if (abrirEscolha) escolher(abrirEscolha); if (!st.raf) st.raf = requestAnimationFrame(loop); return; }
  if (ctx.foco) {
    const a = ctx.dados.porSlug[ctx.foco]; ctx.foco = null;
    st.chaveRota = ''; montarRota(ctx);
    const i = st.paradas.findIndex(p => p.itens.some(x => x.a.slug === a?.slug));
    if (i >= 0) { st.modo = 'rota'; atualizar(ctx); selecionar(i); }
    else if (a?.x !== undefined) { st.modo = 'tudo'; render(root, ctx); vista('3d', false, mundo(a)); return; }
    else atualizar(ctx);
  } else atualizar(ctx);
  st.sujo = true;
  if (abrirEscolha) escolher(abrirEscolha);
  if (!st.raf) st.raf = requestAnimationFrame(loop);
}
