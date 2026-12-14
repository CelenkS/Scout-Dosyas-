// Scout Dosyası - basit service worker: uygulama kabuğunu önbellekte tutar (çevrimdışı açılış),
// index.html her zaman önce ağdan denenir ki güncellemeler hemen gelsin.
const CACHE = 'scout-shell-v18';
const SHELL = ['./', './index.html', './manifest.json', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // API / Firebase isteklerine dokunma
  if (u.pathname.includes('/menajer/')) return; // Menajer ayrı bir uygulama: kendi service worker'ı yönetir
  const fresh = e.request.mode === 'navigate' || /\/(index\.html)?$|version\.json$/.test(u.pathname);
  e.respondWith(fetch(fresh ? new Request(e.request, {cache:'no-store'}) : e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request).then(m => m || caches.match('./index.html'))));
});
