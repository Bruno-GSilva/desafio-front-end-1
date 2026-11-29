// Gerado por scripts/build_sw.mjs — não editar à mão.
const VERSAO = 'c6875d8586';
const PRECACHE = ["./","./data/ativacoes.json","./data/mapa.jpg","./data/mapa.json","./data/palcos.json","./fonts/atkinson-400.woff2","./fonts/atkinson-700.woff2","./fonts/bowlby.woff2","./icons/192.png","./icons/512.png","./index.html","./manifest.webmanifest","./src/app.js","./src/roteiro.js","./src/store.js","./src/tempo.js","./src/util.js","./src/views/caca.js","./src/views/detalhe.js","./src/views/hoje.js","./src/views/mapa3d.js","./src/views/palcos.js","./styles.css","./vendor/OrbitControls.js","./vendor/three.min.js"];
const CACHE = 'cacador-' + VERSAO;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const nomes = await caches.keys();
    const antigos = nomes.filter(n => n.startsWith('cacador-') && n !== CACHE);
    await Promise.all(antigos.map(n => caches.delete(n)));
    await self.clients.claim();
    if (antigos.length) for (const c of await self.clients.matchAll()) c.postMessage({ tipo: 'dados-atualizados', versao: VERSAO });
  })());
});

// Tudo vem do cache primeiro (funciona sem sinal); uma versão nova do app chega com um sw.js novo.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const achado = await cache.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' ? await cache.match('./index.html') : null);
    if (achado) return achado;
    try { return await fetch(req); } catch { return new Response('', { status: 504 }); }
  })());
});
