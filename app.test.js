// The installable app: what gets kept for offline use, and messages shared in from other apps.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = f => fs.readFileSync(`${__dirname}/${f}`);
const manifest = () => JSON.parse(read('manifest.webmanifest'));

// a small stand-in for the browser's service worker world
function worker({ online = true } = {}) {
  const on = {}, stores = {}, asked = [], saved = [];
  const key = r => new URL(typeof r === 'string' ? r : r.url, 'https://x.test/whos-there/').href.split('?')[0];
  const store = n => { const m = stores[n] ||= new Map(); return { put: async (r, v) => { m.set(key(r), v); }, match: async r => m.get(key(r))?.clone(), delete: async r => m.delete(key(r)), addAll: async rs => { for (const r of rs) saved.push(r.cache), m.set(key(r), new Response('kept ' + r)); }, add: async r => { m.set(key(r), new Response('kept')); } }; };
  const self = { addEventListener: (n, f) => { on[n] = f; }, skipWaiting: async () => {}, clients: { claim: async () => {} }, registration: { scope: 'https://x.test/whos-there/' }, location: new URL('https://x.test/whos-there/sw.js') };
  const ctx = { self, URL, Response, Request, FormData, Promise, setTimeout, clearTimeout, console, AbortSignal,
    caches: { open: async n => store(n), keys: async () => Object.keys(stores), delete: async n => delete stores[n], match: async r => { for (const n in stores) { const h = stores[n].get(key(r)); if (h) return h.clone(); } } },
    fetch: async r => { asked.push(key(r)); if (!online) throw new Error('offline'); return new Response('fresh'); } };
  vm.runInNewContext(read('sw.js').toString(), ctx);
  const fire = async (name, extra = {}) => { let p, answered; on[name]({ ...extra, waitUntil: x => { p = x; }, respondWith: x => { answered = true; p = x; } }); return { value: await p, answered }; };
  return { fire, stores, asked, saved };
}
const get = (path, mode = 'no-cors') => ({ request: { method: 'GET', url: 'https://x.test/whos-there/' + path, mode } });

test('everything the page needs is kept for offline use, and exists', async () => {
  const w = worker(); await w.fire('install');
  const kept = Object.values(w.stores).flatMap(m => [...m.keys()]).filter(k => k.startsWith('https://x.test')).map(k => k.replace('https://x.test/whos-there/', '') || 'index.html');
  const html = read('index.html').toString(), needs = [...html.matchAll(/(?:src|href)="([\w.-]+\.(?:js|css|png|svg|webmanifest))"/g)].map(m => m[1]);
  assert.ok(needs.length >= 7);
  for (const n of needs) assert.ok(kept.includes(n), `${n} isn’t kept`);
  for (const k of kept) assert.ok(fs.existsSync(`${__dirname}/${k}`), `${k} is missing`);
});
test('the offline copy skips the browser’s saved files, which can be older than the site', async () => {
  const w = worker(); await w.fire('install'); assert.ok(w.saved.length); assert.ok(w.saved.every(c => c === 'reload'), String(w.saved));
});
test('online, people always get the newest version', async () => {
  const w = worker(); await w.fire('install'); assert.equal(await (await w.fire('fetch', get('engine.js'))).value.text(), 'fresh');
});
test('offline, the kept copy opens', async () => {
  const w = worker({ online: false }); await w.fire('install');
  assert.match(await (await w.fire('fetch', get('engine.js'))).value.text(), /^kept/);
  assert.match(await (await w.fire('fetch', get('?x=1', 'navigate'))).value.text(), /^kept/);
});
test('visiting the privacy page doesn’t replace the start page offline', async () => {
  const w = worker(); await w.fire('install'); await w.fire('fetch', get('privacy.html', 'navigate'));
  assert.match(await w.stores['app-v3'].get('https://x.test/whos-there/').text(), /^kept/); assert.equal(await w.stores['app-v3'].get('https://x.test/whos-there/privacy.html').text(), 'fresh');
});
test('the start page is refreshed however it’s opened', async () => {
  for (const at of ['', 'index.html', '?v=2']) { const w = worker(); await w.fire('install'); await w.fire('fetch', get(at, 'navigate')); assert.equal(await w.stores['app-v3'].get('https://x.test/whos-there/').text(), 'fresh', at); }
});
test('a shared message never leaves the phone', async () => {
  const w = worker(), form = new FormData(); form.set('title', 'Chat'); form.set('text', 'Your parcel is held'); form.set('url', 'https://bad.top/pay');
  const before = w.asked.length, { value, answered } = await w.fire('fetch', { request: { method: 'POST', url: 'https://x.test/whos-there/share', mode: 'navigate', formData: async () => form } });
  assert.ok(answered); assert.equal(value.status, 303); assert.equal(value.headers.get('location'), './#shared'); assert.equal(w.asked.length, before, 'something was sent');
  assert.equal(await w.stores.shared.get('https://x.test/whos-there/shared-text').text(), 'Your parcel is held https://bad.top/pay');
});
test('a link already in the shared text isn’t repeated, and a title alone still counts', async () => {
  for (const [f, want] of [[{ text: 'Look https://bad.top/a', url: 'https://bad.top/a' }, 'Look https://bad.top/a'], [{ title: 'You won!' }, 'You won!']]) {
    const w = worker(), form = new FormData(); for (const k in f) form.set(k, f[k]);
    await w.fire('fetch', { request: { method: 'POST', url: 'https://x.test/whos-there/share', mode: 'navigate', formData: async () => form } });
    assert.equal(await w.stores.shared.get('https://x.test/whos-there/shared-text').text(), want);
  }
});
test('the install details are complete', () => {
  const m = manifest(); assert.ok(m.name && m.short_name.length <= 12 && m.display === 'standalone');
  assert.equal(m.share_target.method, 'POST', 'a shared message must never end up in a web address');
  for (const i of m.icons) { const b = read(i.src), side = +i.sizes.split('x')[0]; assert.equal(b.toString('latin1', 1, 4), 'PNG'); assert.equal(b.readUInt32BE(16), side); assert.equal(b.readUInt32BE(20), side); }
  assert.ok(m.icons.some(i => i.purpose === 'maskable')); assert.ok(m.shortcuts.some(s => s.url.endsWith('#call')));
});

// ---------- how to put it on a phone ----------
const { installWords } = require('./content.js');
test('nothing is offered once it’s installed, or inside Claude', () => {
  assert.equal(installWords({ installed: true, canAsk: true, ready: true, device: 'android' }), null);
  assert.equal(installWords({ inClaude: true, device: 'iphone' }), null);
});
test('a browser that can install gets a button, and only Android is promised the Share menu', () => {
  const a = installWords({ canAsk: true, ready: true, device: 'android' }), m = installWords({ canAsk: true, ready: true, device: 'mac' });
  assert.ok(a.button && m.button); assert.match(a.text, /Share/); assert.doesNotMatch(m.text, /Share/);
});
test('an iPhone gets the steps, with no button that can’t work', () => {
  const i = installWords({ device: 'iphone' }); assert.ok(!i.button); assert.match(i.text, /Add to Home Screen/);
});
test('any other browser isn’t offered something it can’t do', () => assert.equal(installWords({ device: 'windows' }), null));
test('no install button until the part that keeps shared messages on the phone is running', () => assert.equal(installWords({ canAsk: true, ready: false, device: 'android' }), null));
