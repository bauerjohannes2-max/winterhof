// Erzeugt dist/sw.js beim Bauen (Baustein 14):
// - Core-Precache: App-Shell, Skripte/Styles, Icons, Manifest und scharfes Ladebild (splash_art.webp)
// - Qualitäts-Warming nach dem ersten Start: nur die aktive Auflösung (@1x oder @2x) inkl. WebWorker-Texturen
import fs from 'node:fs';
import path from 'node:path';

const CORE_STATIC = [
  './',
  './index.html',
  './manifest.json',
  './assets/splash_art.webp',
  './assets/icon-180.png',
  './assets/icon-512.png'
];

function joinPosix(dir, file) {
  return dir === '.' ? file : `${dir}/${file}`;
}

function pickVariant(srcs, q) {
  const webp = srcs.filter((s) => s.endsWith('.webp') || s.endsWith('.webp.json'));
  const pool = webp.length > 0 ? webp : srcs;
  const tag = q === '2' ? '@2x.' : '@1x.';
  const exact = pool.filter((s) => s.includes(tag));
  if (exact.length > 0) return exact;
  if (q === '1') {
    const base = pool.filter((s) => !s.includes('@2x.'));
    if (base.length > 0) return base;
  }
  return pool;
}

function expandJsonDependencies(genDir, initialRels) {
  const collected = new Set();
  const queue = [...initialRels];
  while (queue.length > 0) {
    const rel = queue.pop();
    if (typeof rel !== 'string' || collected.has(rel)) continue;
    const full = path.join(genDir, rel);
    if (!fs.existsSync(full)) continue;
    collected.add(rel);
    if (rel.endsWith('.json')) {
      const data = JSON.parse(fs.readFileSync(full, 'utf8'));
      const meta = data.meta;
      const dir = path.posix.dirname(rel);
      if (typeof meta?.image === 'string') queue.push(joinPosix(dir, meta.image));
      for (const extra of meta?.related_multi_packs ?? []) {
        if (typeof extra === 'string') queue.push(joinPosix(dir, extra));
      }
    }
  }
  return [...collected].map((rel) => `./assets/gen/${rel}`).sort();
}

export function collectBundleData(distDir, buildId) {
  const coreSet = new Set(CORE_STATIC);

  const assetsDir = path.join(distDir, 'assets');
  if (fs.existsSync(assetsDir)) {
    for (const entry of fs.readdirSync(assetsDir, { withFileTypes: true })) {
      if (entry.isFile() && /\.(js|css|webp|png|json|woff2)$/i.test(entry.name)) {
        coreSet.add(`./assets/${entry.name}`);
      }
    }
  }

  const uiDir = path.join(distDir, 'assets', 'ui');
  if (fs.existsSync(uiDir)) {
    for (const entry of fs.readdirSync(uiDir, { withFileTypes: true })) {
      if (entry.isFile() && /\.(webp|png)$/i.test(entry.name)) {
        coreSet.add(`./assets/ui/${entry.name}`);
      }
    }
  }

  const fontsDir = path.join(distDir, 'assets', 'fonts');
  if (fs.existsSync(fontsDir)) {
    for (const entry of fs.readdirSync(fontsDir, { withFileTypes: true })) {
      if (entry.isFile() && /\.woff2$/i.test(entry.name)) {
        coreSet.add(`./assets/fonts/${entry.name}`);
      }
    }
  }

  const genDir = path.join(distDir, 'assets', 'gen');
  const manifestPath = path.join(genDir, 'manifest.json');
  const qualityAssets = { '1': [], '2': [] };

  if (fs.existsSync(manifestPath)) {
    coreSet.add('./assets/gen/manifest.json');
    coreSet.add(`./assets/gen/manifest.json?v=${buildId}`);
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    for (const q of ['1', '2']) {
      const seeds = [];
      for (const bundle of manifest.bundles ?? []) {
        for (const asset of bundle.assets ?? []) {
          const srcs = (Array.isArray(asset.src) ? asset.src : [asset.src]).filter((s) => typeof s === 'string');
          seeds.push(...pickVariant(srcs, q));
        }
      }
      qualityAssets[q] = expandJsonDependencies(genDir, seeds);
    }
  }

  return {
    coreUrls: [...coreSet].sort(),
    qualityAssets
  };
}

export function renderServiceWorker({ buildId, coreUrls, qualityAssets }) {
  return `// Automatisch erzeugt beim Bauen (Baustein 14) – nicht von Hand bearbeiten.
const CACHE = ${JSON.stringify(`winterhof-${buildId}`)};
const CORE = ${JSON.stringify(coreUrls, null, 2)};
const QUALITY_ASSETS = ${JSON.stringify(qualityAssets, null, 2)};

const toAbs = (rel) => new URL(rel, self.registration.scope).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(CORE.map(toAbs)))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('winterhof-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function warmUrls(urls) {
  const cache = await caches.open(CACHE);
  let count = 0;
  for (const rel of urls) {
    const abs = toAbs(rel);
    if (await cache.match(abs, { ignoreVary: true })) continue;
    try {
      const res = await fetch(abs);
      if (res.ok) {
        await cache.put(abs, res);
        count++;
      }
    } catch {
      // Einzelne Datei offline fehlgeschlagen: stiller Übersprung
    }
  }
  return count;
}

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;
  let urls = null;
  if (data.type === 'WARM_QUALITY') {
    const q = String(data.quality) === '1' ? '1' : '2';
    urls = QUALITY_ASSETS[q] || [];
  } else if (data.type === 'CACHE_URLS' && Array.isArray(data.urls)) {
    urls = data.urls.filter((u) => typeof u === 'string');
  }
  if (!urls) return;
  const replyPort = event.ports && event.ports[0];
  event.waitUntil(
    warmUrls(urls).then(
      (count) => { if (replyPort) replyPort.postMessage({ ok: true, count }); },
      () => { if (replyPort) replyPort.postMessage({ ok: false, count: 0 }); }
    )
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js')) return;

  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = (await cache.match(req, { ignoreVary: true })) || (await cache.match(toAbs('./index.html'), { ignoreVary: true }));
      if (cached) return cached;
      try {
        const res = await fetch(req);
        if (res.ok && res.type === 'basic') await cache.put(req, res.clone());
        return res;
      } catch {
        return new Response('Offline', { status: 503 });
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreVary: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res.ok && res.type === 'basic') {
        await cache.put(req, res.clone());
      }
      return res;
    } catch {
      const loose = await cache.match(req, { ignoreSearch: true, ignoreVary: true });
      if (loose) return loose;
      return new Response('Offline', { status: 503 });
    }
  })());
});
`;
}

export function writeServiceWorker(distDir, buildId) {
  const data = collectBundleData(distDir, buildId);
  const code = renderServiceWorker({ buildId, ...data });
  fs.writeFileSync(path.join(distDir, 'sw.js'), code, 'utf8');
  return data;
}
