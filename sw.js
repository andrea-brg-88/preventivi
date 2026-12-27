/* Cache offline: l'app funziona senza rete dopo la prima apertura. */
const CACHE = 'preventivi-v1.2.2';
const FILES = ['./', 'index.html', 'styles.css', 'calc.js', 'defaults.js', 'pdf.js', 'app.js', 'vendor/jspdf.umd.min.js',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  // Le cache sono in comune con le altre app sullo stesso dominio: cancello solo le vecchie versioni di Preventivi.
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('preventivi-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
