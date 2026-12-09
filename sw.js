/* TaraCast · Service Worker (PWA)
   Guarda solo el "marco" de la app para abrirla sin conexión.
   NO toca música, Jamendo, Gemini ni ninguna llamada a APIs: todo lo externo pasa directo a la red. */
const VERSION = 'taracast-shell-v12';
const SHELL = ['index.html', 'manifest.json', 'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin || u.pathname.startsWith('/api/')) return;       // APIs y servidor: siempre red
  if (r.mode === 'navigate') {                                                        // abrir la app: red primero (recibe actualizaciones), caché si no hay internet
    e.respondWith(fetch(r).then((res) => { const copy = res.clone(); caches.open(VERSION).then((c) => c.put('index.html', copy)); return res; })
      .catch(() => caches.match('index.html')));
    return;
  }
  const name = u.pathname.split('/').pop();
  if (SHELL.includes(name)) e.respondWith(caches.match(r).then((hit) => hit || fetch(r)));
});
