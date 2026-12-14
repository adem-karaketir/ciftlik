/*
 * Agrovia service worker (Sürüm 4.09): uygulama internet yokken de açılır.
 * Bu dosya bir şablondur; derlemede (vite.config.ts › servisCalisani) SURUM ve DOSYALAR doldurularak dist/sw.js yazılır.
 * - Sayfa açılışı: önce internetten, olmazsa telefondaki son kopyadan.
 * - Uygulama dosyaları (/assets, /brand, /foto, manifest): telefondan; yoksa internetten alınıp saklanır.
 * - Sunucu (Supabase) istekleri, /ocr dosyaları ve GET dışı istekler hiç ele alınmaz.
 */
const SURUM = '__SURUM__';
const ONBELLEK = 'agrovia-' + SURUM;
const FOTO = 'agrovia-foto';
const DOSYALAR = __DOSYALAR__;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(ONBELLEK).then((c) => c.addAll(DOSYALAR)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('agrovia-') && k !== ONBELLEK && k !== FOTO).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin || u.pathname.startsWith('/ocr/') || u.pathname === '/sw.js') return;
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then((res) => {
      if (res.ok) { const k = res.clone(); void caches.open(ONBELLEK).then((c) => c.put('/', k)); }
      return res;
    }).catch(() => caches.open(ONBELLEK).then((c) => c.match('/', { ignoreVary: true })).then((x) => x || caches.match('/', { ignoreVary: true })).then((x) => x || Response.error())));
    return;
  }
  const yol = u.pathname;
  if (yol.startsWith('/assets/') || yol.startsWith('/brand/') || yol.startsWith('/foto/') || yol === '/manifest.webmanifest') {
    e.respondWith(caches.match(r, { ignoreVary: true }).then((x) => x || fetch(r).then((res) => {
      if (res.ok) { const k = res.clone(); void caches.open(yol.startsWith('/foto/') ? FOTO : ONBELLEK).then((c) => c.put(r, k)); }
      return res;
    })));
  }
});
