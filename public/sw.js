/* Offline cache: app shell + on-device inference assets.
 *
 * The disease model (/models/), its metadata and the self-hosted ONNX
 * Runtime WASM (/ort/) are precached so leaf scans run without a
 * connection. Those paths are cache-first; everything else keeps the
 * network-first shell behaviour.
 *
 * Bump CACHE whenever the model, labels or runtime version changes —
 * cache-first assets are otherwise served until the version changes.
 * Model precaching is best-effort: if the model files are not deployed
 * yet, install still succeeds and the scan page shows its honest
 * "model unavailable" state. */
const CACHE = "crop-scout-shell-v4";
const SHELL = ["/", "/scan", "/scout", "/reports", "/dashboard", "/auth"];
const MODEL_ASSETS = [
  "/models/plant-disease.onnx",
  "/models/labels.json",
  "/ort/ort-wasm-simd-threaded.wasm",
  "/ort/ort-wasm-simd-threaded.mjs",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then(async (cache) => {
        await cache.addAll(SHELL);
        // Best-effort per file: a missing model must not fail install.
        await Promise.all(
          MODEL_ASSETS.map((url) => cache.add(url).catch(() => {}))
        );
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isModelAsset(url) {
  return url.pathname.startsWith("/models/") || url.pathname.startsWith("/ort/");
}

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);

  if (url.origin === self.location.origin && isModelAsset(url)) {
    // Cache-first: model + runtime are large and versioned by CACHE above.
    event.respondWith(
      caches.match(event.request).then(
        (hit) =>
          hit ||
          fetch(event.request).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(event.request, copy)).catch(() => {});
            }
            return res;
          })
      )
    );
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(event.request, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(event.request).then((hit) => hit || caches.match("/")))
  );
});
