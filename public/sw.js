// Makes the game open with no signal. The game itself is network first, so a
// deploy is picked up the next time it is opened online and the cache is only
// the fallback. The ink prints are kept for good the first time each is shown:
// they never change under one printing (`PRINTING`, src/ink/ink.ts, which this
// number must match), and there are too many to ask after each time.
// v4: the ink; a new name drops the old caches on activate.
const PRINTING = 1;
const GAME = 'hearth-and-harbour-v4';
const PRINTS = `hearth-prints-${PRINTING}`;

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== GAME && key !== PRINTS).map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

const keep = (event, name, response) => {
  if (!response.ok) return response;
  const copy = response.clone();
  // A phone out of room keeps nothing more; the game goes on from the network.
  event.waitUntil(
    caches
      .open(name)
      .then((cache) => cache.put(event.request, copy))
      .catch(() => undefined),
  );
  return response;
};

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/ink/')) {
    event.respondWith(
      caches
        .match(request, { cacheName: PRINTS })
        .then((had) => had ?? fetch(request).then((response) => keep(event, PRINTS, response))),
    );
    return;
  }
  event.respondWith(
    fetch(request)
      .then((response) => keep(event, GAME, response))
      .catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        if (request.mode === 'navigate') {
          const shell = await caches.match('/');
          if (shell) return shell;
        }
        return Response.error();
      }),
  );
});
