// Offline support. App files: network first (so updates show up), cache as fallback.
// Fonts and Pyodide from CDNs: cache first, saved after the first successful load.
const CACHE = 'shellquest';
const SHELL = ['./', 'index.html', 'css/style.css', 'manifest.webmanifest', 'icons/icon.svg', 'img/city-far.svg', 'img/cyberattack.svg',
  'img/portraits/nova.webp', 'img/portraits/you.webp', 'img/portraits/glitch.webp', 'img/portraits/razor.webp', 'img/portraits/mirror.webp', 'img/portraits/null.webp', 'img/portraits/vanta.webp', 'img/portraits/overseer.webp',
  'js/missions.js', 'js/lab.js', 'js/snippets.js', 'js/characters.js', 'js/battle.js', 'js/core.js', 'js/learn.js', 'js/arena.js', 'js/escape.js', 'js/breach.js', 'js/home.js', 'js/main.js'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith('http')) return;
  const keep = res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; };
  e.respondWith(new URL(req.url).origin === location.origin
    ? fetch(req, { cache: 'no-cache' }).then(keep).catch(() => caches.match(req)) // revalidate: never serve a stale HTTP-cached file
    : caches.match(req).then(hit => hit || fetch(req).then(keep)));
});
