// My Pocket Therapy Companion: offline support.
// Network first: when online, people always get the newest version you uploaded.
// When offline, the last saved copy opens instead.
const CACHE = 'mypocket-v26';
const VOICE = 'mypocket-voice';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== VOICE).map(k => caches.delete(k)))).then(() => caches.open(VOICE)).then(c => c.keys().then(ks => Promise.all(ks.filter(k => !/(british-1|woman-3|man-3)\.bin$/.test(k.url)).map(k => c.delete(k))))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // The recorded voices are large and never change, so they download once and then open from the phone.
  if (/\/voice-[a-z]+-\d+\.bin$/.test(new URL(req.url).pathname)) {
    e.respondWith(caches.open(VOICE).then(c => c.match(req.url).then(hit => hit || fetch(req).then(res => { if (res && res.ok) c.put(req.url, res.clone()); return res; }))));
    return;
  }
  e.respondWith(
    fetch(req, {cache: 'no-store'}).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
  );
});
