/*
 * Service worker GNOSIS : rend l'application installable et utilisable avec
 * un réseau instable.
 *
 * - Les pages ne sont jamais mises en cache : elles contiennent des données
 *   personnelles (notes, paiements) qui ne doivent pas rester sur un appareil
 *   partagé. Sans réseau, la page « Hors connexion » s'affiche à la place.
 * - Les fichiers statiques versionnés de Next.js (/_next/static), les polices,
 *   les icônes et les images publiques sont servis depuis le cache : les écrans
 *   s'ouvrent vite, même sur une connexion lente.
 * - Rien n'est intercepté hors de l'origine (Supabase, API) ni hors GET.
 */
const VERSION = "gnosis-v1";
const STATIC = `${VERSION}-static`;
const OFFLINE = "/hors-ligne";
const PRECACHE = [OFFLINE, "/pwa/icone-192.png", "/pwa/icone-512.png", "/images/gnosis/symbole.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const isStatic = (url) =>
  url.pathname.startsWith("/_next/static/") ||
  url.pathname.startsWith("/pwa/") ||
  url.pathname.startsWith("/images/") ||
  /\.(?:woff2?|png|jpe?g|webp|avif|svg|ico)$/.test(url.pathname);

/** Les anciennes versions des fichiers s'accumulent à chaque mise en ligne : on garde les plus récents. */
const MAX_ENTRIES = 300;
async function trim(cache) {
  const keys = await cache.keys();
  const extra = keys.filter((k) => !PRECACHE.includes(new URL(k.url).pathname)).slice(0, Math.max(0, keys.length - MAX_ENTRIES));
  await Promise.all(extra.map((k) => cache.delete(k)));
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/auth/")) return;

  // Navigation : toujours le réseau ; la page hors connexion en secours.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => (await caches.match(OFFLINE)) || Response.error()),
    );
    return;
  }

  // Fichiers statiques : le cache d'abord, puis le réseau (et mise en cache).
  if (isStatic(url)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok && response.type === "basic") {
              const copy = response.clone();
              caches.open(STATIC).then((cache) => cache.put(request, copy).then(() => trim(cache)));
            }
            return response;
          }),
      ),
    );
  }
});

self.addEventListener("message", (event) => {
  if (event.data === "skip-waiting") self.skipWaiting();
});
