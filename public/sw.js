/*
 * Service worker: offline screen, cached app files and birthday notifications.
 * Photos, pages and Supabase responses are never cached, so nothing private stays behind.
 */
const CACHE = "pg-" + (new URL(self.location.href).searchParams.get("v") || "dev");

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(["/offline.html", "/icons/icon-192.png"])));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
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

// The push carries no data, so the message lives here.
const QUOTES = [
  "May your year be full of moments worth keeping.",
  "Another year, another album of beautiful memories.",
  "The best is still waiting to be photographed.",
  "Count your life by smiles, not by years.",
];

self.addEventListener("push", (event) => {
  const quote = QUOTES[new Date().getFullYear() % QUOTES.length];
  event.waitUntil(
    self.registration.showNotification("Happy birthday! 🎂", {
      body: `Warm wishes from Mouleeswaran. “${quote}”`,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: "birthday",
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow("/"));
});
