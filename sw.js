// Keeps the app working without a connection, and receives messages shared from other apps without sending them anywhere.
const KEPT = 'app-v1';
const SHELL = ['./', 'style.css', 'engine.js', 'content.js', 'art.js', 'app.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png'];
const QR = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js';
const OUTSIDE = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net'];

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(KEPT); await c.addAll(SHELL.map(f => new Request(new URL(f, self.registration.scope), { cache: 'reload' }))); // straight from the site, not the browser's saved files
  try { await c.add(new Request(QR, { mode: 'cors' })); } catch {} // the QR reader is nice to have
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
  if (OUTSIDE.includes(u.hostname)) return e.respondWith(kept(r));
});

// the newest version if we're online, the kept one if not: old scam rules are better than none
async function newest(r) {
  const c = await caches.open(KEPT), page = r.mode === 'navigate';
  try {
    const res = await fetch(page ? r.url : r, { cache: 'no-cache', signal: AbortSignal.timeout(6000) });
    if (res.ok) await c.put(page ? './' : r, res.clone());
    return res;
  } catch { return await c.match(page ? './' : r) || Response.error(); }
}
async function kept(r) {
  const had = await caches.match(r); if (had) return had;
  const res = await fetch(r); if (res.ok || res.type === 'opaque') (await caches.open(KEPT)).put(r, res.clone());
  return res;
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
