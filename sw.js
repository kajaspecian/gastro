// Offline support: precache the whole (small) app, serve cache-first.
// Bump CACHE on every release. tests/sw.test.js checks that ASSETS lists every file.
const CACHE = 'specai-gastro-v0.6.0';
const ASSETS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/app.css',
  'css/print.css',
  'fonts/SpecAI-Display-VF.woff2',
  'fonts/SpecAI-Text-VF.woff2',
  'fonts/JetBrainsMono-VF.woff2',
  'assets/specai-mark-dark.svg',
  'assets/specai-mark-light.svg',
  'assets/specai-mark-draft.svg',
  'licenses/README.txt',
  'js/app.js',
  'js/config.js',
  'js/store.js',
  'js/ui.js',
  'js/demo-data.js',
  'js/promo.js',
  'js/upsell.js',
  'js/lib/allergens.js',
  'js/lib/attendance.js',
  'js/lib/csv.js',
  'js/lib/dates.js',
  'js/lib/ics.js',
  'js/lib/pricing.js',
  'js/lib/scheduler.js',
  'js/screens/allergens.js',
  'js/screens/attendance.js',
  'js/screens/availability.js',
  'js/screens/common.js',
  'js/screens/dashboard.js',
  'js/screens/full.js',
  'js/screens/data.js',
  'js/screens/operations.js',
  'js/screens/pricing.js',
  'js/screens/schedule.js',
  'js/screens/shopping.js',
  'js/screens/team.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Network first: visitors always get the latest release; the cache is only the offline fallback.
// (Cache-first used to keep showing an old version until several reloads.)
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true }).then((hit) => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())),
      ),
  );
});
