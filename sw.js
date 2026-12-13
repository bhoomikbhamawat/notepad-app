// Offline support for the installed app (v46).
// Page, app icon and manifest: network first (so a new icon / name shows up), saved copy when offline.
// GitHub API calls are never touched.
const CACHE = 'northstar-v46';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  // drops the old 'notes-v1' cache that kept serving the old "Notes" icon
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;   // sync / GitHub API: untouched
  if (url.searchParams.has('fresh')) return;                                 // "is there a newer version?" check: network only
  const isPage = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
  const key = isPage ? 'index.html' : url.pathname.split('/').pop();
  e.respondWith(fetch(req, { cache: 'no-store' }).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key, copy)); }
    return res;
  }).catch(() => caches.match(key).then(r => r || caches.match(isPage ? './' : req, { ignoreSearch: true }))));
});
