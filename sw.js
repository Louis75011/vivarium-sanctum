/*
 * Service worker of Vivarium Sanctum.
 * Local shell cached at install, the page asked from the network first (new version as soon as it exists), the rest served from the cache.
 * To force an update, change VERSION.
 */
const VERSION = 'v1.2.0';
const CACHE = `vivarium-sanctum-${VERSION}`;
const SHELL = [
  './',
  'index.html',
  'css/style.css',
  'js/intro.js',
  'js/bande.js', 'js/affiche.js', 'img/bande/2.jpg', 'img/bande/3.jpg', 'img/bande/4.jpg', 'img/bande/5.jpg', 'img/bande/6.jpg', 'img/bande/7.jpg', 'js/socle.js',
  'js/tactile.js',
  'js/donnees.js',
  'js/moteur.js',
  'js/niveaux.js',
  'js/zones.js',
  'js/sauvegarde.js',
  'js/audio.js',
  'js/dessin.js',
  'js/entrees.js',
  'js/ui.js',
  'js/monde.js',
  'js/combat.js',
  'js/menus.js',
  'js/recit.js',
  'js/aide.js',
  'js/extras.js',
  'manifest.webmanifest',
  'icons/icon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('vivarium-sanctum-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('index.html', copy)); }
          return res;
        })
        .catch(() => caches.match('index.html'))
    );
    return;
  }
  event.respondWith(caches.match(req).then((hit) => hit || fetch(req)));
});
