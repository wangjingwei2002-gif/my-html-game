const C = 'inv-v1';
const SHELL = ['./', 'index.html', 'manifest.json', 'icon.svg', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(SHELL).catch(() => {})));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      // 只清自己（inv- 開頭）的舊版快取；同網站其他程式的快取不要動
      .then(ks => Promise.all(ks.filter(k => k.startsWith('inv-') && k !== C).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// 收到雲端推播（App 關閉時也會觸發）：顯示通知
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || '🔔 該買東西了', {
    body: d.body || '',
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    tag: d.tag || 'inv-remind',
    renotify: true,
    data: { url: d.url || './' }
  }));
});

// 點系統通知：回到已開啟的畫面，沒有就開新視窗
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
      for (const c of cs) { if ('focus' in c) return c.focus(); }
      return self.clients.openWindow('./');
    })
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
