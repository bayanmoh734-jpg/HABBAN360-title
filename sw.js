// Studios (Kathab + Dahd) — one offline copy for the whole site.
// First visit (online): every page of the site is saved on the device.
// Later visits: pages open from that copy, with or without internet, and refresh in the background.
const CACHE = 'studios-v9-haban360-footer';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png',
  './kathab.html', './haban.html', './quotes.html', './dahd.html', './design.html', './form.html'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // also clears the copies made by the older, separate studio versions
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE && /^(studios-|kathab-title-|dahd-studio-)/.test(k)).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
  // a page: always answer with that folder's index.html
  let key = req;
  if (req.mode === 'navigate') { const u = new URL(url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname, url); key = u.href; }
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(key, { ignoreSearch: true });
    const refresh = fetch(req).then(res => { if (res && res.ok && res.type === 'basic') cache.put(key, res.clone()); return res; }).catch(() => null);
    if (hit) { e.waitUntil(refresh); return hit; }
    const res = await refresh;
    return res || (req.mode === 'navigate' ? cache.match(new URL('index.html', self.registration.scope).href) : Response.error());
  }));
});
