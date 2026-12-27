const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('./content.js'), A = require('./art.js'), E = require('./engine.js');

test('every lock has instructions for every device and a drawing on the door', () => {
  for (const l of C.LOCKS) {
    for (const d of Object.keys(C.DEVICES)) assert.ok((l.how[d] || l.how.all || []).length, `${l.id} ${d}`);
    assert.ok(A.HW[l.id], l.id);
  }
});
test('plan steps only point at plans that exist', () => {
  const ids = new Set(C.PLANS.map(p => p.id));
  for (const p of C.PLANS) for (const s of p.steps) for (const g of s.go || []) assert.ok(ids.has(g.plan));
});
test('every {placeholder} in a plan is filled for every country', () => {
  for (const p of C.PLANS) for (const s of p.steps) for (const [, k] of s.d.matchAll(/\{(\w+)\}/g))
    for (const [c, v] of Object.entries(C.COUNTRIES)) assert.ok(v[k], `${c}.${k}`);
});
test('all outside links use https', () => {
  for (const p of C.PLANS) for (const s of p.steps) for (const [, u] of s.links || []) assert.match(u, /^https:\/\//);
  for (const c of Object.values(C.COUNTRIES)) for (const l of c.lines) assert.match(l[2], /^https:\/\//);
});
test('every scam type the engine can return has advice and a costume', () => {
  for (const t of ['parcel', 'bank', 'family', 'tech', 'official', 'prize', 'money', 'romance', 'blackmail', 'account', 'generic']) {
    assert.ok(C.TYPES[t].next.length >= 2, t); assert.ok(A.wolf(t).length > 100, t);
  }
});
test('the examples show what they claim to show', () => {
  const want = { 'Parcel text': ['wolf', 'parcel'], '“Hi Mum”': ['wolf', 'family'], 'Job offer': ['wolf', 'money'], 'Virus pop-up': ['wolf', 'tech'], 'A friend': ['clear', 'generic'] };
  for (const x of C.EXAMPLES) { const r = E.analyse(x.text); assert.deepEqual([r.verdict, r.type], want[x.name], `${x.name} ${r.score}`); }
});
test('samples use the money and words of the visitor’s country, and still work', () => {
  assert.match(C.local('pay £1.99, Mum', 'in'), /₹\d+, Mum/);
  assert.equal(C.local('pay £1.99, Mum', 'us'), 'pay $1.99, Mom');
  assert.equal(C.local('pay £1.99, Mum', 'uk'), 'pay £1.99, Mum');
  for (const c of Object.keys(C.COUNTRIES)) for (const x of C.EXAMPLES.slice(0, 4)) assert.equal(E.analyse(C.local(x.text, c)).verdict, 'wolf', `${c} ${x.name}`);
});
