// Network first; the last page and scorecard are served when offline.
const KEEP = ['/', '/api/matches/demo'];
self.addEventListener('install', e => e.waitUntil(caches.open('krik').then(c => c.addAll(KEEP))));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !KEEP.includes(new URL(e.request.url).pathname)) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open('krik').then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
