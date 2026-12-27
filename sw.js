// Mỗi lần phát hành: tăng số ở CACHE, ?v= trong index.html và chữ V trong style.css.
// Có mạng thì lấy bản mới nhất, mất mạng thì chạy bản đã lưu.
const CACHE = 'magic-jewelry-v4';
const FILES = ['./', 'style.css', 'manifest.webmanifest', 'js/core.js', 'js/songs.js', 'js/art.js', 'js/music.js', 'js/main.js',
  'assets/backgrounds.png', 'assets/bo-mach.svg', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/icon-180.png'];
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('magic-jewelry-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/music/')) return;
  // no-cache: luôn hỏi lại máy chủ, không dùng bản cũ trình duyệt còn giữ
  e.respondWith(fetch(e.request.url, { cache: 'no-cache' }).then((r) => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))); }
    return r;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? caches.match('./') : Response.error())));
});
