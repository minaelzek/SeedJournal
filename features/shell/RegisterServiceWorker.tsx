"use client";

import { useEffect } from "react";

export function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    let refreshing = false;
    const hadController = Boolean(navigator.serviceWorker.controller);
    const onControllerChange = () => {
      // First visit claims the page; reloading would wipe in-progress welcome input.
      if (!hadController || refreshing) return;
      refreshing = true;
      window.location.reload();
    };

    const register = () => {
      void navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .then((registration) => {
          const watch = (worker: ServiceWorker | null) => {
            if (!worker) return;
            worker.addEventListener("statechange", () => {
              if (
                worker.state === "installed" &&
                navigator.serviceWorker.controller
              ) {
                worker.postMessage("SKIP_WAITING");
              }
            });
          };

          watch(registration.waiting);
          registration.addEventListener("updatefound", () => {
            watch(registration.installing);
          });
        })
        .catch(() => {
          // Offline shell is progressive enhancement; the journal still works online.
        });
    };

    navigator.serviceWorker.addEventListener(
      "controllerchange",
      onControllerChange,
    );

    const start = () => {
      if (typeof window.requestIdleCallback === "function") {
        window.requestIdleCallback(() => register(), { timeout: 2500 });
        return;
      }
      window.setTimeout(register, 1);
    };

    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });

    return () => {
      window.removeEventListener("load", start);
      navigator.serviceWorker.removeEventListener(
        "controllerchange",
        onControllerChange,
      );
    };
  }, []);

  return null;
}
