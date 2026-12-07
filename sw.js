"use strict";
// Refresh shell for per-session working sets and compact rest timer.
const SW_RELEASE = "v621",
  CACHE_PREFIX = "unvrsl-",
  SHELL = `${CACHE_PREFIX}shell-${SW_RELEASE}`,
  MEDIA = `${CACHE_PREFIX}media-${SW_RELEASE}`;
// Exact versioned URLs only: never return an asset from another release.
// Publish the new shell immediately. Optional assets are cached as the page uses them.
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL);
    const response = await fetch("./index.html", {cache:"reload"});
    if(!response.ok) throw new Error("New app shell could not be downloaded");
    await cache.put("./index.html",response);
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter(
            (k) =>
              /^unvrsl-(?:shell|media|cache|assets|v\d)/.test(k) &&
              ![SHELL, MEDIA].includes(k),
          )
          .map((k) => caches.delete(k)),
      );
      await self.clients.claim();
      for (const c of await self.clients.matchAll({ type: "window" }))
        if (!new URL(c.url).pathname.startsWith(new URL('beta/', self.registration.scope).pathname)) c.postMessage({ type: "UNVRSL_RELEASE_READY", release: SW_RELEASE });
    })(),
  ),
);
self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING" || event.data === "SKIP_WAITING")
    self.skipWaiting();
});
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const u = new URL(req.url);
  // Preview navigation and resources must never fall back to the stable shell.
  const betaPath = new URL('beta/', self.registration.scope).pathname;
  if (u.origin === self.location.origin && (u.pathname === betaPath.slice(0,-1) || u.pathname.startsWith(betaPath))) return;
  const trustedMedia =
    u.origin === "https://raw.githubusercontent.com" &&
    u.pathname.startsWith("/hasaneyldrm/exercises-dataset/") &&
    /\.(gif|png|jpg)$/.test(u.pathname);
  if (u.origin !== self.location.origin && !trustedMedia) return;
  if (
    !(
      /\.(?:js|css|json|png|svg|gif|jpg|webmanifest)$/.test(u.pathname) ||
      req.mode === "navigate"
    )
  )
    return;
  event.respondWith(
    (async () => {
      const isMedia = /\.(gif|png|jpg|svg)$/.test(u.pathname),
        cache = await caches.open(isMedia ? MEDIA : SHELL);
      if (req.mode === "navigate") {
        try {
          const r = await fetch(req, { cache: "no-cache" });
          if (r.ok) return r;
          throw new Error("Navigation unavailable");
        } catch {
          return (await cache.match(u.pathname.endsWith("/intake.html") ? "intake.html" : "./index.html")) || Response.error();
        }
      }
      const cached = await cache.match(req);
      if (cached) return cached;
      const response = await fetch(req);
      if (response.ok) {
        await cache.put(req, response.clone());
        if (isMedia) {
          const keys = await cache.keys();
          if (keys.length > 220) await cache.delete(keys[0]);
        }
      }
      return response;
    })(),
  );
});

