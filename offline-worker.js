// Cache only the generated public edition. No API, private pages or form submissions.
const cacheKey = "gallery-" + BUILD_ID,
  files = new Set(PUBLIC_FILES);
self.addEventListener("install", (event) =>
  event.waitUntil(caches.open(cacheKey).then((c) => c.addAll([...files]))),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith("gallery-") && name !== cacheKey) await caches.delete(name);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const req = event.request,
    u = new URL(req.url);
  if (req.method !== "GET" || u.origin !== self.location.origin) return;
  let path = u.pathname;
  if (path === "/showroom" || path === "/portfolio") path += "/";
  if (path === "/recruiter" || /^\/projects\/[a-z0-9-]+$/.test(path)) path += "/";
  if (!files.has(path)) return;
  event.respondWith(fetch(req).catch(async () => (await caches.open(cacheKey)).match(path)));
});
