// 電波なしでも起動できるように本体を端末へ保存する。__VERSION__ は build.mjs が入れる
const PRE = 'marunomi-', NAME = PRE + '__VERSION__', FONT = PRE + 'font';
const FILES = ['./', 'app.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))));
// 同じ住所に別のゲームもありうるので、自分の古い保存だけ消す
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PRE) && k !== NAME && k !== FONT).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', (e) => {
  if (e.data === 'update') self.skipWaiting();
  if (e.data?.fonts) e.waitUntil(caches.open(FONT).then((c) => Promise.all(e.data.fonts.filter((u) => /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(u)).map(async (u) => { if (!(await c.match(u))) { const r = await fetch(u, { mode: 'cors' }); if (r.ok) await c.put(u, r); } }).map((p) => p.catch(() => {})))));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (/^fonts\./.test(u.hostname)) { e.respondWith(caches.match(e.request.url).then((r) => r || fetch(e.request))); return; }
  if (u.origin !== location.origin) return;
  e.respondWith(caches.open(NAME).then((c) => (e.request.mode === 'navigate' ? c.match('./') : c.match(e.request, { ignoreSearch: true }))).then((r) => r || fetch(e.request)));
});
