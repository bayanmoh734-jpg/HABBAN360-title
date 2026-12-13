// Kathab Title — offline support.
// First visit (online): every file of the app is saved on the device.
// Later visits: the app opens from that copy instantly, with or without internet,
// and quietly refreshes the copy in the background when a connection is available.
const CACHE = 'kathab-title-v3';
const FILES = ['./', './index.html', './manifest.webmanifest', './sw.js', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('kathab-title-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const isPage = req.mode === 'navigate';
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(isPage ? './index.html' : req, { ignoreSearch: true });
    const refresh = fetch(req).then(res => {
      if (res && res.ok && res.type === 'basic') cache.put(isPage ? './index.html' : req, res.clone());
      return res;
    }).catch(() => null);
    if (hit) { e.waitUntil(refresh); return hit; }
    const res = await refresh;
    return res || (isPage ? cache.match('./index.html') : Response.error());
  }));
});
