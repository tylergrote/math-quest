// Offline support. Change VERSION on each release so old files are cleared. Only this app's caches (m8-) are touched.
const VERSION = 'm8-2026-12-28c';
const SHELL = ['./', 'index.html', 'app.js', 'questions.js', 'guide.js', 'cloud.js', 'firebase-config.js', 'vendor/firebase.js', 'vendor/qrcode.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => {
  // cache: 'reload' skips the browser's own short-term cache, so a new version never stores old files
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('m8-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  const mine = u.origin === location.origin;
  const fonts = u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com';
  if (!mine && !fonts) return;            // the database talks to Firebase directly
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: mine });
    const net = (mine ? fetch(u.href, { cache: 'no-cache' }) : fetch(e.request)).then(r => { if (r.ok) c.put(mine ? new Request(u.origin + u.pathname) : e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
