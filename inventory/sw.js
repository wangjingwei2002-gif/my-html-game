const C = 'inv-v1';
const SHELL = ['./', 'index.html', 'manifest.json', 'icon.svg', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(SHELL).catch(() => {})));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin === location.origin) {
    // 自己的檔案：先連網（確保拿到最新版），失敗就用快取（離線可開）
    e.respondWith(
      fetch(e.request)
        .then(r => { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); return r; })
        .catch(() => caches.match(e.request).then(m => m || caches.match('index.html')))
    );
  } else if ((u.hostname === 'www.gstatic.com' && u.pathname.includes('/firebasejs/')) ||
             (u.hostname === 'cdn.jsdelivr.net' && u.pathname.includes('html5-qrcode'))) {
    // Firebase 與條碼掃描元件：快取優先，離線時也能啟動
    e.respondWith(
      caches.match(e.request).then(m => m || fetch(e.request).then(r => {
        const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); return r;
      }))
    );
  }
});
