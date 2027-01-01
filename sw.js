"use strict";
// Keep the on-demand food catalog available offline.
const SW_RELEASE = "v908",
  CACHE_PREFIX = "unvrsl-",
  SHELL = `${CACHE_PREFIX}shell-${SW_RELEASE}`,
  MEDIA = `${CACHE_PREFIX}media-stable-v1`;
// Install the complete local shell before activating the next release.
// Keep exercise media independent of the release; exact URL cache keys remain mandatory.
// Immutable atlases survive shell upgrades after the first visit to Arcade.
const atlases=new Set(['kettlebell.png?v=831','plate.png?v=831','shaker.png?v=831','sneaker.png?v=840','vector.json?v=840']);
const scope = self.registration.scope;
const localURL = value => new URL(value,scope);
const betaPath = localURL('beta/').pathname;
const isBeta = u => u.origin===self.location.origin&&(u.pathname===betaPath.slice(0,-1)||u.pathname.startsWith(betaPath));
async function fetchAsset(cache,url){
  const key=localURL(url).href;
  if(await cache.match(key))return;
  const response=await fetch(key,{cache:localURL(key).searchParams.has('v')?'default':'reload'});
  if(!response.ok)throw Error('Missing app asset: '+url);
  await cache.put(key,response);
}
self.addEventListener("install",event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(SHELL),url=localURL('index.html').href;
    const response=await fetch(url,{cache:'reload'});
    if(!response.ok)throw Error('New app shell could not be downloaded');
    const html=await response.clone().text();
    const version=html.match(/__unvrslRelease\s*=\s*['"](v\d+)['"]/)?.[1];
    if(version!==SW_RELEASE)throw Error('App shell release mismatch');
    const files=new Set([...html.matchAll(/(?:src|href)="([^"#]+)"/g)].map(m=>m[1]).filter(x=>{const u=localURL(x);return u.origin===self.location.origin&&!isBeta(u)&&/\.(?:js|css|json|png|svg|ico|webmanifest)$/.test(u.pathname)}));
    const bundled=new Set([...html.matchAll(/data-packed="([^"]+)"/g)].flatMap(m=>m[1].split(' ').map(name=>name+'.js')));
    const loader=[...files].find(x=>/^frequent-patch\.js\?/.test(x));
    if(loader){
      await fetchAsset(cache,loader);
      const source=await (await cache.match(localURL(loader).href)).text();
      for(const m of source.matchAll(/['"]([a-z0-9][a-z0-9-]*\.js)(?:\?v=\d+)?['"]/gi)){
        if(!bundled.has(m[1])&&![...files].some(x=>localURL(x).pathname===localURL(m[1]).pathname))files.add(m[1]+'?v='+SW_RELEASE.slice(1));
      }
    }
    files.add('legal.html');
    for(const file of ['cloud.js?v=850','account-sync.js?v=850','persistence-safety.js?v=850'])files.add(file);
    for(const file of ['client-final-runtime.js?v=825','client-program-picker.js?v=825','stable-client-profile.js?v=825'])files.add(file);
    // Optional scenes and illustrations enter the cache on first use.
    files.add('preview-mobile-fix.js?v='+SW_RELEASE.slice(1));
    const queue=[...files];
    // Bounded parallel fetches avoid a burst of over 100 simultaneous requests.
    await Promise.all(Array.from({length:6},async()=>{while(queue.length)await fetchAsset(cache,queue.shift())}));
    await cache.put(url,response);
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
        if (!isBeta(new URL(c.url))) c.postMessage({ type: "UNVRSL_RELEASE_READY", release: SW_RELEASE });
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
  if (isBeta(u)) return;
  // Never retain version probes in the shell or return a previous release.
  if(u.origin===self.location.origin&&u.searchParams.has("release-check")&&/(?:^|\/)(?:sw\.js|index\.html)$/.test(u.pathname))return;
  // Public client pages are live data views. Never substitute a cached shell or stale script.
  if(u.origin===self.location.origin&&/(?:^|\/)(?:progress\.html|public-progress\.js|booking\.html|booking-v877\.js)$/.test(u.pathname)){
    event.respondWith(fetch(req,{cache:"no-store"}));return;
  }
  const trustedMedia =
    u.origin === "https://raw.githubusercontent.com" &&
    u.pathname.startsWith("/hasaneyldrm/exercises-dataset/") &&
    /\.(gif|png|jpg)$/.test(u.pathname);
  const modelData =
    u.origin === "https://raw.githubusercontent.com" &&
    u.pathname.startsWith("/cihataykas/talktofit-3d-exercises/61230a8e997d0199d31db7978fc77ba22f13c1dd/data/") &&
    /\.(?:bin|json|jpg)$/.test(u.pathname);
  if (u.origin !== self.location.origin && !trustedMedia && !modelData) return;
  if (
    !(
      /\.(?:m?js|css|json|png|svg|gif|jpg|webp|bin|webmanifest)$/.test(u.pathname) ||
      req.mode === "navigate"
    )
  )
    return;
  event.respondWith(
    (async () => {
      const atlas=u.origin===self.location.origin&&u.pathname.startsWith(localURL("assets/arcade/").pathname)&&atlases.has(u.pathname.split('/').pop()+u.search);
      const isMedia = atlas || modelData || /\.(gif|png|jpg|webp|svg)$/.test(u.pathname)&&!(u.origin===self.location.origin&&u.pathname.startsWith(localURL("assets/arcade/").pathname)),
        cache = await caches.open(isMedia ? MEDIA : SHELL);
      if (req.mode === "navigate") {
        try {
          const r = await fetch(req, { cache: "no-cache" });
          if (r.ok) return r;
          throw new Error("Navigation unavailable");
        } catch {
          return (await cache.match(localURL(u.pathname.endsWith("/legal.html") ? "legal.html" : u.pathname.endsWith("/intake.html") ? "intake.html" : "index.html").href)) || Response.error();
        }
      }
      const cached = await cache.match(req);
      if (cached) return cached;
      const response = await fetch(req);
      if (response.ok) {
        try { await cache.put(req, response.clone()); } catch (_) { return response; }
        if (isMedia) {
          const keys = await cache.keys();
          if (keys.length > 220) await cache.delete(keys[0]);
        }
      }
      return response;
    })(),
  );
});






