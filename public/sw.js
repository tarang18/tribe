const CACHE_NAME = 'tribe-ota-cache-v2';

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  const data = event?.data;
  if (!data || !data.type) return;

  if (data.type === 'SKIP_WAITING') {
    event.waitUntil(self.skipWaiting());
    return;
  }

  if (data.type === 'CLEAR_OTA_CACHE') {
    event.waitUntil(
      (async () => {
        try {
          const keys = await caches.keys();
          await Promise.all(keys.map((k) => caches.delete(k)));
        } catch {
          // Ignore cache clear failures
        }
      })()
    );
    return;
  }

  if (data.type === 'PRUNE_ASSETS' && Array.isArray(data.validAssets)) {
    event.waitUntil(
      (async () => {
        try {
          const cache = await caches.open(CACHE_NAME);
          const validSet = new Set(
            data.validAssets.map((rel) => new URL(rel, self.registration.scope).href)
          );
          const requests = await cache.keys();
          await Promise.all(
            requests.map((req) => {
              if (req.url.includes('/assets/') && !validSet.has(req.url)) {
                return cache.delete(req);
              }
              return Promise.resolve();
            })
          );
        } catch {
          // Ignore pruning errors
        }
      })()
    );
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (!req || req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Never intercept API calls, update manifests, or service worker updates
  if (
    url.pathname.includes('/api/') ||
    url.pathname.endsWith('/ota-manifest.json') ||
    url.pathname.endsWith('/app-version.json') ||
    url.pathname.endsWith('/sw.js')
  ) {
    return;
  }

  // Standalone HTML pages cache under their own URL (never replaced with index.html)
  const isStandaloneHtml = /\/(download|privacy|terms|delete-account)\.html$/i.test(url.pathname);
  if (isStandaloneHtml) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        try {
          const fresh = await fetch(new Request(req.url, { cache: 'no-store' }));
          if (fresh && fresh.ok) {
            await cache.put(req.url, fresh.clone());
          }
          return fresh;
        } catch {
          const cached = await cache.match(req.url);
          if (cached) return cached;
          return new Response('Offline — reconnect to view this page.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
        }
      })()
    );
    return;
  }

  // App shell HTML: always network-first with no-store so OTA updates never get stuck on old HTML
  const isHtmlNav =
    req.mode === 'navigate' ||
    url.pathname === '/' ||
    url.pathname.endsWith('/index.html') ||
    url.pathname.endsWith('/tribe') ||
    url.pathname.endsWith('/tribe/') ||
    url.pathname.endsWith('/gymtrack') ||
    url.pathname.endsWith('/gymtrack/');

  if (isHtmlNav) {
    const cleanShellUrl = new URL('./index.html', self.registration.scope).href;
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        try {
          const fresh = await fetch(new Request(req.url, { cache: 'no-store' }));
          const ct = fresh.headers.get('content-type') || '';
          if (fresh && fresh.ok && ct.includes('text/html')) {
            await cache.put(cleanShellUrl, fresh.clone());
          }
          return fresh;
        } catch {
          const fallback =
            (await cache.match(cleanShellUrl)) ||
            (await cache.match(req, { ignoreSearch: true }));
          if (fallback) return fallback;
          return new Response(
            '<!doctype html><html><body style="font-family:sans-serif;padding:2rem;background:#faf5ee;color:#16151a;"><h2>TRIBE is offline</h2><p>Reconnect once to load the latest app shell.</p></body></html>',
            { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
          );
        }
      })()
    );
    return;
  }

  // Static app icons and manifest (stale-while-revalidate)
  const isStaticShellAsset = /\/(icon-192\.png|icon-512\.png|icon\.svg|manifest\.json)$/i.test(
    url.pathname
  );
  if (isStaticShellAsset) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(req);
        const networkPromise = fetch(req)
          .then((fresh) => {
            if (fresh && fresh.ok) {
              cache.put(req, fresh.clone());
            }
            return fresh;
          })
          .catch(() => null);
        return cached || (await networkPromise) || new Response('', { status: 504 });
      })()
    );
    return;
  }

  // Content-hashed bundle assets (cache-first for instant delta updates)
  const isHashedAsset =
    url.pathname.includes('/assets/') &&
    /-[A-Za-z0-9_-]{6,}\.(js|css|svg|png|webp|woff2?|json)$/i.test(url.pathname);

  if (isHashedAsset) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(req);
        if (cached) return cached;
        const fresh = await fetch(req);
        const ct = fresh.headers.get('content-type') || '';
        // Never cache an HTML 404/error page under a JS/CSS asset URL
        if (fresh && fresh.ok && !(/\.js$|\.css$/i.test(url.pathname) && ct.includes('text/html'))) {
          await cache.put(req, fresh.clone());
        }
        return fresh;
      })()
    );
  }
});
