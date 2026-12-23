"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useState } from "react";

type InstallEvent = Event & { prompt: () => Promise<void> };

let installEvent: InstallEvent | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

// Registered at import time so an early event is not missed.
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    installEvent = e as InstallEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    installEvent = null;
    emit();
  });
}

/** The browser's install prompt, when it offers one. */
export function useInstallPrompt() {
  const event = useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => installEvent,
    () => null,
  );
  return event
    ? async () => {
        await event.prompt();
        installEvent = null;
        emit();
      }
    : null;
}

/** Registers the service worker and offers a refresh when a new version is waiting. */
export function UpdateBanner() {
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    let registration: ServiceWorkerRegistration | undefined;
    const check = (worker: ServiceWorker | null) => {
      worker?.addEventListener("statechange", () => {
        if (worker.state === "installed" && navigator.serviceWorker.controller) setWaiting(worker);
      });
    };
    navigator.serviceWorker
      .register(`/sw.js?v=${process.env.NEXT_PUBLIC_BUILD_ID}`, { scope: "/", updateViaCache: "none" })
      .then((reg) => {
        registration = reg;
        if (reg.waiting && navigator.serviceWorker.controller) setWaiting(reg.waiting);
        reg.addEventListener("updatefound", () => check(reg.installing));
      })
      .catch(() => {});
    const onVisible = () => document.visibilityState === "visible" && void registration?.update();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  if (!waiting) return null;
  return (
    <button
      type="button"
      className="btn fixed top-3 left-1/2 z-40 -translate-x-1/2 whitespace-nowrap shadow-xl"
      onClick={() => {
        navigator.serviceWorker.addEventListener("controllerchange", () => location.reload(), { once: true });
        waiting.postMessage("SKIP_WAITING");
      }}
    >
      New version available, tap to refresh
    </button>
  );
}
