/* ============================================================
   나의 AI 오피스 — 서비스 워커
   - 앱 셸과 이미지는 캐시 우선, HTML 은 네트워크 우선
   - live-status.json 은 절대 캐시하지 않습니다(실시간 복호화)
   - CACHE 버전을 올리면 새 배포가 바로 반영됩니다.
   ============================================================ */
var CACHE = 'ai-office-3d-v25';
var CORE = [
  './',
  './index.html',
  './app.css?v=25',
  './app.js?v=25',
  './lock.css?v=25',
  './lock.js?v=25',
  './firebase-config.js?v=25',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './assets/office-3d.png',
  './assets/office-3d.webp',
  './assets/chars/nico-stand.png',
  './assets/chars/minjae-stand.png',
  './assets/chars/hayun-stand.png',
  './assets/chars/seojun-stand.png',
  './assets/chars/yujin-stand.png',
  './assets/chars/nico-sit.png',
  './assets/chars/minjae-sit.png',
  './assets/chars/hayun-sit.png',
  './assets/chars/seojun-sit.png',
  './assets/chars/yujin-sit.png',
  './assets/chars/nico-face.png',
  './assets/chars/minjae-face.png',
  './assets/chars/hayun-face.png',
  './assets/chars/seojun-face.png',
  './assets/chars/yujin-face.png'
];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(CORE.map(function (u) {
        return c.add(new Request(u, { cache: 'reload' })).catch(function () { /* 하나 실패해도 설치 */ });
      }));
    })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;

  /* 실시간 현황은 항상 네트워크 */
  if (/live-status\.json$/.test(url.pathname)) {
    e.respondWith(fetch(req, { cache: 'no-store' }).catch(function () {
      return new Response('{}', { status: 404, headers: { 'Content-Type': 'application/json' } });
    }));
    return;
  }

  /* HTML 문서는 네트워크 우선(새 배포 반영) */
  if (req.mode === 'navigate' || /\.html$/.test(url.pathname) || url.pathname.endsWith('/')) {
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) { return hit || caches.match('./index.html'); });
      })
    );
    return;
  }

  /* 그 밖의 정적 자원은 캐시 우선 + 백그라운드 갱신 */
  e.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) {
        fetch(req).then(function (res) {
          if (res && res.ok) caches.open(CACHE).then(function (c) { c.put(req, res); });
        }).catch(function () {});
        return hit;
      }
      return fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      });
    })
  );
});
