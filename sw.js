"use strict";
/* オカメインコ体調管理 — アプリ本体(シェル)だけをキャッシュする Service Worker
   Firebase / Firestore など外部通信には一切関与しない。 */
var CACHE_NAME = "cockatiel-shell-v1";
var SHELL_FILES = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon-180.png",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(SHELL_FILES);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key !== CACHE_NAME) return caches.delete(key);
        return null;
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  /* GET 以外は素通し */
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  /* 外部オリジン (Firebase / Firestore / Google APIs 等) は素通し — キャッシュしない */
  if (url.origin !== self.location.origin) return;
  /* 同一オリジンのみ stale-while-revalidate */
  event.respondWith(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.match(req, { ignoreSearch: true }).then(function (cached) {
        var network = fetch(req).then(function (res) {
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        }).catch(function () {
          return cached;
        });
        return cached || network;
      });
    })
  );
});
