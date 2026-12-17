/* LUMEN OS — service worker (offline support)
   Bump CACHE when you change any file so installed copies update. */
const CACHE = 'lumen-os-v1.0.0';
const ASSETS = [
  './', 'index.html', 'manifest.webmanifest',
  'css/lumen.css', 'css/apps.css', 'css/office.css',
  'js/core.js', 'js/vfs.js', 'js/wm.js', 'js/docctl.js', 'js/shell.js',
  'js/apps/settings.js', 'js/apps/files.js', 'js/apps/browser.js', 'js/apps/docs.js', 'js/apps/slides.js', 'js/apps/sheets.js',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

/* network first for the app shell (so updates show up), cache as fallback when offline */
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return res; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html')))
  );
});
