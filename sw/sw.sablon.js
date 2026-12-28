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
  if (u.pathname.startsWith('/seyitogullari')) return; // geçici taslak site (25 Aralık 2026); public/seyitogullari ile birlikte silinir
  if (u.pathname === '/cekirdek' || u.pathname.startsWith('/cekirdek/')) return; // işletme sahibinin çekirdek defteri; Agrovia'nın parçası değil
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

/* Telefona bildirim (Sürüm 4.37): sunucu her sabah o günün hatırlatma özetini gönderir; dokununca ilgili sayfa açılır. */
// Sürüm 4.69: hedef yalnız bu sitenin bir sayfası olabilir ("//başka-site", "/\\..." veya tam adres kabul edilmez)
const icHedef = (h) => (typeof h === 'string' && /^\/(?![\/\\])[^\s\\]*$/.test(h) ? h : '/gorevler');
self.addEventListener('push', (e) => {
  let m = { baslik: 'Agrovia', metin: 'Yeni hatırlatmanız var.', hedef: '/gorevler' };
  try { if (e.data) m = { ...m, ...e.data.json() }; } catch { /* düz yazı gelirse varsayılan */ }
  const hedef = icHedef(m.hedef);
  // Sürüm 4.68: anlık bildirimler (ör. reddedilen süt) kendi etiketiyle gelir, sabah hatırlatmasının yerine geçmez
  const tag = typeof m.etiket === 'string' && /^agrovia-[\w-]{1,80}$/.test(m.etiket) ? m.etiket : 'agrovia-hatirlatma';
  e.waitUntil(self.registration.showNotification(m.baslik, {
    body: m.metin, icon: '/brand/icon-192.png', badge: '/brand/icon-48.png', tag, data: { hedef }, lang: 'tr',
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const hedef = icHedef(e.notification.data && e.notification.data.hedef);
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((L) => {
    const acik = L.find((c) => new URL(c.url).origin === self.location.origin);
    // önce öne getirilir (dokunma izni bu sırada geçerli), sonra sayfaya gidilir
    if (acik) return acik.focus().then((c) => (c || acik).navigate(hedef)).catch(() => undefined);
    return self.clients.openWindow(hedef);
  }));
});
