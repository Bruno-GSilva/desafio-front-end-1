// Gerado por scripts/build_sw.mjs — não editar à mão.
const VERSAO = 'f683a4a14f';
const PRECACHE = ["./","./data/ativacoes.json","./data/dicas.json","./data/logos/11.png","./data/logos/13.png","./data/logos/18.png","./data/logos/19.png","./data/logos/20.png","./data/logos/21.png","./data/logos/24.png","./data/logos/25.png","./data/logos/26.png","./data/logos/27.png","./data/logos/28.png","./data/logos/29.png","./data/logos/30.png","./data/logos/31.png","./data/logos/32.png","./data/logos/33.png","./data/logos/34.png","./data/logos/36.png","./data/logos/37.png","./data/logos/39.png","./data/logos/41.png","./data/logos/42.png","./data/logos/44.png","./data/logos/45.png","./data/logos/46.png","./data/logos/47.png","./data/logos/48.png","./data/logos/49.png","./data/logos/50.png","./data/logos/52.png","./data/logos/53.png","./data/logos/55.png","./data/logos/56.png","./data/logos/57.png","./data/logos/58.png","./data/logos/59.png","./data/logos/60.png","./data/logos/61.png","./data/logos/62.png","./data/logos/63.png","./data/logos/64.png","./data/logos/65.png","./data/logos/66.png","./data/logos/67.png","./data/logos/68.png","./data/logos/69.png","./data/logos/70.png","./data/logos/71.png","./data/logos/72.png","./data/logos/73.png","./data/logos/74.png","./data/logos/79.png","./data/logos/80.png","./data/logos/81.png","./data/logos/82.png","./data/logos/83.png","./data/logos/84.png","./data/logos/85.png","./data/logos/86.png","./data/logos/87.png","./data/logos/88.png","./data/mapa.jpg","./data/mapa.json","./data/palcos.json","./fonts/overpass.woff2","./icons/192.png","./icons/512.png","./index.html","./manifest.webmanifest","./src/app.js","./src/dicas.js","./src/guia.js","./src/montar.js","./src/pontos.js","./src/roteiro.js","./src/sessoes.js","./src/store.js","./src/tempo.js","./src/tutorial.js","./src/util.js","./src/views/ajustes.js","./src/views/caca.js","./src/views/detalhe.js","./src/views/hoje.js","./src/views/mapa3d.js","./src/views/montar.js","./src/views/palcos.js","./styles.css","./vendor/OrbitControls.js","./vendor/three.min.js"];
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
