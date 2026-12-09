// Modelo 3D PR990: guarda o app no aparelho para abrir offline.
// Os ladrilhos da imagem (t/) ficam guardados à medida que você navega.
// Mude VERSAO sempre que o index.html for atualizado, para o celular baixar a versão nova.
const VERSAO = 'obra3d-v10';
const LADRILHOS = 'obra3d-tiles-2';
const LEVES = ['manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

async function guardarIndex(cache) {
  // o index fica atrás da senha do hub: só guarda se veio o app, não a tela de login
  const r = await fetch('./', {credentials: 'same-origin', cache: 'no-store'});
  if (r.ok && !r.redirected && !new URL(r.url).pathname.startsWith('/login')) await cache.put('./', r.clone());
}

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(async c => { await c.addAll(LEVES); await guardarIndex(c).catch(() => {}); }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('obra3d-') && k !== VERSAO && k !== LADRILHOS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || !u.pathname.startsWith('/obra3d/')) return;
  if (u.pathname.startsWith('/obra3d/t/')) {
    e.respondWith(caches.open(LADRILHOS).then(async c => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      const r = await fetch(e.request);
      if (r.ok && !r.redirected) c.put(e.request, r.clone());
      return r;
    }));
    return;
  }
  const nav = e.request.mode === 'navigate';
  const chave = nav || u.pathname === '/obra3d/' || u.pathname === '/obra3d/index.html' ? './' : e.request;
  e.respondWith(caches.open(VERSAO).then(async c => {
    const hit = await c.match(chave, {ignoreSearch: true});
    if (hit) return hit;
    const r = await fetch(e.request);
    if (nav && r.ok && !r.redirected) c.put('./', r.clone());
    return r;
  }));
});
