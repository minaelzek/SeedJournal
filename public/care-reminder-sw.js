/* Push-ready care reminder worker. Local notices only; no server spam. */
self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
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
