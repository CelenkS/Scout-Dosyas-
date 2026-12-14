// Menajer yeni adrese taşındı: eski önbelleği temizle ve bu servis çalışanını kaldır.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('menajer')) await caches.delete(k);
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate('https://celenks.github.io/Menajer/');
})()));
