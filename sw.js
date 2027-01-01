/* Lightweight service worker for Find the Letter PWA (network-first for app shell). */

var CACHE_NAME = "find-the-letter-v14";
var APP_ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/style.css",
  "./icons/icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
  "./js/main.js",
  "./js/game.js",
  "./js/motion.js",
  "./js/config.js",
  "./js/state.js",
  "./js/storage.js",
  "./js/i18n.js",
  "./js/words.js",
  "./js/audio.js",
  "./js/camera.js",
  "./js/timer.js",
  "./js/recognition.js",
  "./audio/alarm.mp3",
  "./audio/de/5.mp3",
  "./audio/de/4.mp3",
  "./audio/de/3.mp3",
  "./audio/de/2.mp3",
  "./audio/de/1.mp3",
  "./audio/de/hello-1.mp3",
  "./audio/de/hello-2.mp3",
  "./audio/de/hello-3.mp3",
  "./audio/de/hello-4.mp3",
  "./audio/de/hello-5.mp3",
  "./audio/de/hello-6.mp3",
  "./audio/de/hello-7.mp3",
  "./audio/de/hello-8.mp3",
  "./audio/de/hello-9.mp3",
  "./audio/de/hello-10.mp3",
  "./audio/de/hello-11.mp3",
  "./audio/de/hello-12.mp3",
  "./audio/en/5.mp3",
  "./audio/en/4.mp3",
  "./audio/en/3.mp3",
  "./audio/en/2.mp3",
  "./audio/en/1.mp3",
  "./audio/en/hello-1.mp3",
  "./audio/en/hello-2.mp3",
  "./audio/en/hello-3.mp3",
  "./audio/en/hello-4.mp3",
  "./audio/en/hello-5.mp3",
  "./audio/en/hello-6.mp3",
  "./audio/en/hello-7.mp3",
  "./audio/en/hello-8.mp3",
  "./audio/en/hello-9.mp3",
  "./audio/en/hello-10.mp3",
  "./audio/en/hello-11.mp3",
  "./audio/en/hello-12.mp3"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) { return cache.addAll(APP_ASSETS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys
          .filter(function (k) { return k !== CACHE_NAME; })
          .map(function (k) { return caches.delete(k); })
      );
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  /* Network-first so GitHub Pages updates arrive right away, with offline fallback. */
  event.respondWith(
    fetch(req).then(function (res) {
      if (res && res.status === 200) {
        var copy = res.clone();
        caches.open(CACHE_NAME).then(function (cache) {
          cache.put(req, copy);
        }).catch(function () {});
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (cached) {
        return cached || caches.match("./index.html");
      });
    })
  );
});
