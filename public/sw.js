/*
 * Service worker: offline screen, cached app files and birthday notifications.
 * Photos, pages and Supabase responses are never cached, so nothing private stays behind.
 */
importScripts("/wishes.js");

const CACHE = "pg-" + (new URL(self.location.href).searchParams.get("v") || "dev");

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(["/offline.html", "/icons/loom-v2-192.png"])));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== "pg-user").map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match("/offline.html")));
  } else if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(CACHE).then((c) => c.put(request, copy));
            }
            return response;
          }),
      ),
    );
  }
});

// The push carries no data, so the wish is picked here.
async function showBirthday() {
  const saved = await (await caches.open("pg-user")).match("/pg-user-id");
  const userId = saved ? await saved.text() : "";
  await self.registration.showNotification("Happy birthday from Loom! 🎂", {
    body: `${self.pgBirthday.pick(userId, new Date().getFullYear())} Warm wishes from Mouleeswaran.`,
    icon: "/icons/loom-v2-192.png",
    badge: "/icons/loom-v2-badge.png",
    tag: "birthday",
  });
}

self.addEventListener("push", (event) => event.waitUntil(showBirthday()));

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow("/"));
});
