// Service worker: la app abre sin conexión. Sube VERSION cuando cambies archivos.
const VERSION = "el-v2";
const SHELL = [
  "./",
  "index.html",
  "css/app.css",
  "css/acid.css",
  "js/app.js",
  "js/ui.js",
  "js/games.js",
  "js/trivia.js",
  "js/store.js",
  "js/drops.js",
  "js/drops-w2.js",
  "js/drops-w3.js",
  "js/content.js",
  "js/explore.js",
  "js/explore-a.js",
  "js/explore-b.js",
  "js/review.js",
  "js/ai.js",
  "manifest.webmanifest",
  "icons/icon.svg",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/apple-touch-icon.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Nunca interceptar la API de Claude.
  if (url.hostname === "api.anthropic.com") return;

  // Archivos propios: red primero (para recibir actualizaciones), caché si no hay conexión.
  if (url.origin === self.location.origin) {
    e.respondWith(
      fetch(req, { cache: "no-cache" })
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match("index.html")))
    );
    return;
  }

  // Fuentes y SDK (CDN): caché primero.
  if (/fonts\.(googleapis|gstatic)\.com$|^esm\.sh$/.test(url.hostname)) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(req, copy));
            return res;
          })
      )
    );
  }
});
