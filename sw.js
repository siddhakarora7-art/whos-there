// Keeps the app working without a connection, and receives messages shared from other apps without sending them anywhere.
const KEPT = 'app-v3';
const SHELL = ['./', 'style.css', 'engine.js', 'content.js', 'art.js', 'app.js', 'privacy.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'vendor/jsQR.js',
  'fonts/gabarito-latin-wght-normal.woff2', 'fonts/gabarito-latin-ext-wght-normal.woff2', 'fonts/atkinson-hyperlegible-next-latin-wght-normal.woff2', 'fonts/atkinson-hyperlegible-next-latin-ext-wght-normal.woff2'];

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(KEPT); await c.addAll(SHELL.map(f => new Request(new URL(f, self.registration.scope), { cache: 'reload' }))); // straight from the site, not the browser's saved files
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== KEPT && k !== 'shared') await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url), ours = u.origin === self.location.origin;
  if (r.method === 'POST' && ours && u.pathname.endsWith('/share')) return e.respondWith(receive(r));
  if (r.method !== 'GET') return;
  if (ours) return e.respondWith(newest(r));
});

// the newest version if we're online, the kept one if not: old scam rules are better than none
async function newest(r) {
  const c = await caches.open(KEPT), page = r.mode === 'navigate';
  const at = page && /\/(index\.html)?$/.test(new URL(r.url).pathname) ? './' : r; // however the start page is opened, keep one copy
  try {
    const res = await fetch(page ? r.url : r, { cache: 'no-cache', signal: AbortSignal.timeout(6000) });
    if (res.ok) await c.put(at, res.clone());
    return res;
  } catch { return await c.match(at) || (page && await c.match('./')) || Response.error(); }
}

// a message shared from another app waits here for a moment; the page reads it once and deletes it
async function receive(r) {
  const c = await caches.open('shared');
  try {
    const f = await r.formData(), get = k => String(f.get(k) || '').trim(), url = get('url'), body = get('text');
    const text = [body, body.includes(url) ? '' : url].filter(Boolean).join(' ') || get('title'), pic = f.get('picture');
    if (text) await c.put('shared-text', new Response(text));
    if (pic && pic.size) await c.put('shared-picture', new Response(pic, { headers: { 'content-type': pic.type } }));
  } catch {}
  return new Response(null, { status: 303, headers: { location: './#shared' } });
}
