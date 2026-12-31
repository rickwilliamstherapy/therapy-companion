// My Pocket Therapy Companion: offline support.
// Network first: when online, people always get the newest version you uploaded.
// When offline, the last saved copy opens instead.
const CACHE = 'mypocket-v55';
const VOICE = 'mypocket-voice';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
// Nice to have offline. If one is missing the app still installs.
const ART = ['./art-river.webp', './art-fly.webp', './art-clouds.webp'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES).then(() => Promise.all(ART.map(a => c.add(a).catch(() => {}))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== VOICE).map(k => caches.delete(k)))).then(() => caches.open(VOICE)).then(c => c.keys().then(ks => Promise.all(ks.filter(k => !/(woman-4\.bin|man-4\.bin|river-5\.html|more-4\.bin|fly-5\.html|clouds-6\.html|breathe-6\.html|breathe-sound-4\.bin|bubw-2\.bin|bubm-2\.bin|mindful-1\.html|mindful-sound-1\.bin|mindw-1\.bin|mindm-1\.bin)$/.test(k.url)).map(k => c.delete(k))))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // The games, breathing screen and recorded voices are large, and a new version always gets a new name, so they download once and then open from the phone.
  if (/\/(voice-[a-z]+-\d+\.bin|game-[a-z]+-\d+\.html|breathe-\d+\.html|breathe-sound-\d+\.bin|mindful-\d+\.html|mindful-sound-\d+\.bin)$/.test(new URL(req.url).pathname)) {
    e.respondWith(caches.open(VOICE).then(c => c.match(req.url).then(hit => hit || fetch(req).then(res => { if (res && res.ok) c.put(req.url, res.clone()); return res; }))));
    return;
  }
  // Everything else: ask for the newest copy. The server answers "not changed" in a few bytes when it is the same.
  // On a weak signal, open the saved copy after 3.5 seconds and finish the update quietly for next time.
  const fresh = fetch(req, {cache: 'no-cache'}).then(res => {
    if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  });
  const saved = () => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : undefined));
  const slow = new Promise(ok => setTimeout(ok, 3500)).then(saved).then(r => r || fresh);
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(Promise.race([fresh, slow]).catch(() => saved().then(r => r || Response.error())));
});
