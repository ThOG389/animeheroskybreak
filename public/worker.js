const release = {"version":"four-1079074c312a4bde","shell":["./","./skybreak.js","./skybreak.css","./combos.html","./skybreak.webmanifest","./mark.svg","./images/goku.svg","./images/ichigo.svg","./images/icon-192.png","./images/icon-512.png","./images/luffy.svg","./images/naruto.svg","./images/sky.jpg","./images/skybreak.svg","./fighters/goku.glb","./fighters/goku.png","./fighters/ichigo.glb","./fighters/ichigo.png","./fighters/luffy.glb","./fighters/luffy.png","./fighters/naruto.glb","./fighters/naruto.png","./assets/arena.glb","./assets/effects.glb","./assets/audio/air.wav","./assets/audio/awaken.wav","./assets/audio/back.wav","./assets/audio/beam.wav","./assets/audio/blast.wav","./assets/audio/block.wav","./assets/audio/break.wav","./assets/audio/charge.wav","./assets/audio/clash.wav","./assets/audio/confirm.wav","./assets/audio/cursor.wav","./assets/audio/dash.wav","./assets/audio/defeat.wav","./assets/audio/deflect.wav","./assets/audio/evade.wav","./assets/audio/fight.wav","./assets/audio/heavy.wav","./assets/audio/ion.wav","./assets/audio/kira.wav","./assets/audio/ko.wav","./assets/audio/land.wav","./assets/audio/light.wav","./assets/audio/ready.wav","./assets/audio/rook.wav","./assets/audio/score.mp3","./assets/audio/step.wav","./assets/audio/swing.wav","./assets/audio/vale.wav","./assets/audio/victory.wav","./assets/audio/windup.wav"]};
const home = self.registration.scope;
const prefix = "skybreak.shell." + home;
const name = prefix + release.version;
const pages = new Set(release.shell.map((file) => new URL(file, home).href));

function isValidForCache(url, response) {
  if (!response || !response.ok) return false;
  const isHtml = url === home || url.endsWith(".html");
  const type = response.headers.get("content-type") || "";
  return isHtml || !type.includes("text/html");
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(name);
      await Promise.allSettled(
        [...pages].map(async (url) => {
          const response = await fetch(url);
          if (isValidForCache(url, response)) await cache.put(url, response);
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const obsolete = (await caches.keys()).filter((key) => key.startsWith(prefix) && key !== name);
      await Promise.all(obsolete.map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (request.mode === "navigate") url.search = "";
  const key = url.href === home + "index.html" ? home : url.href;
  if (!pages.has(key)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(name);
      if (request.mode === "navigate") {
        // Online navigation should always pick up the latest build.
        try {
          const init = typeof AbortSignal !== "undefined" && AbortSignal.timeout ? { signal: AbortSignal.timeout(4000) } : undefined;
          const response = await fetch(request, init);
          if (response.ok) {
            void cache.put(key, response.clone()).catch(() => {});
            return response;
          }
        } catch {}
      }
      const cached = await cache.match(key);
      if (cached) return cached;
      const response = await fetch(request);
      if (isValidForCache(key, response)) void cache.put(key, response.clone()).catch(() => {});
      return response;
    })(),
  );
});
