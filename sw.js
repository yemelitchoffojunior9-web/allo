/* Allodirect — service worker simple
   - prend la main tout de suite (mises à jour automatiques) ;
   - réseau d'abord pour la page (toujours la dernière version), cache en secours hors connexion. */
const CACHE = 'allo-shell-v1';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;            /* Supabase, images externes… : réseau direct */
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const res = await fetch(req, { cache: 'no-store' });
        const c = await caches.open(CACHE);
        c.put('./', res.clone());
        return res;
      } catch (_) {
        const c = await caches.open(CACHE);
        return (await c.match('./')) || Response.error();
      }
    })());
  }
});
