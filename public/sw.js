/* Seed Journal offline shell. Caches immutable /assets/* and a calm fallback.
 * Encrypted journal writes stay in the existing IndexedDB outbox — this worker
 * never caches API responses or private HTML. Care notices share this worker
 * so a reminder registration cannot replace the offline shell. */

const SHELL_CACHE = "seedjournal-shell-v3";
const ASSET_CACHE = "seedjournal-assets-v2";
const SHELL_URLS = ["/offline", "/offline.html", "/icon.svg", "/icons/icon-192.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(async (cache) => {
      await Promise.all(
        SHELL_URLS.map(async (url) => {
          try {
            const response = await fetch(url, { redirect: "follow" });
            if (response.ok) await cache.put(url, response);
          } catch {
            // A missing shell URL must not block service worker install.
          }
        }),
      );
      await self.skipWaiting();
    }),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== SHELL_CACHE && key !== ASSET_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(cacheFirstAsset(request));
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(networkFirstNavigate(request));
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = event.notification.data?.url || "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client) {
          client.focus();
          if ("navigate" in client) client.navigate(target);
          return;
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(target);
      return undefined;
    }),
  );
});

self.addEventListener("push", (event) => {
  let body = "The sakura is open to care — only if you feel like writing.";
  try {
    const payload = event.data ? event.data.json() : null;
    if (payload && typeof payload.body === "string" && payload.body.trim()) {
      body = payload.body.trim();
    }
  } catch {
    const text = event.data ? event.data.text() : "";
    if (text.trim()) body = text.trim();
  }
  event.waitUntil(
    self.showNotification("Seed Journal", {
      body,
      tag: "seed-journal-care",
      data: { url: "/" },
    }),
  );
});

async function cacheFirstAsset(request) {
  const cache = await caches.open(ASSET_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    cache.put(request, response.clone());
  }
  return response;
}

async function networkFirstNavigate(request) {
  try {
    return await fetch(request);
  } catch {
    const cache = await caches.open(SHELL_CACHE);
    const offline =
      (await cache.match("/offline")) || (await cache.match("/offline.html"));
    if (offline) return offline;
    return new Response("The garden is offline. Reconnect to open your journal.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
