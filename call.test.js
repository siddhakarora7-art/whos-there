// Help while someone is on the phone, answers that can clear a real bill, and languages the quick check can't read.
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('./engine.js');
const C = require('./content.js');
const r = t => E.analyse(t);

// ---------- other languages ----------
for (const t of [
  'Ihr Konto wurde gesperrt, bitte sofort bestätigen', 'Akaun anda telah digantung. Sila sahkan sekarang', 'Hi beta, khana kha liya?',
  'Your OTP mat batana kisi ko bhai', 'Aapka khata band ho jayega', 'Uw rekening is geblokkeerd', 'Il tuo conto è stato bloccato',
  'Sua conta foi bloqueada', 'Su cuenta está bloqueada', 'Votre compte est bloqué', 'Hesabınız askıya alındı', 'Twoje konto zostało zablokowane'
, 'Tu paquete está retenido', 'Haz clic aquí para recibir tu premio', 'Bonjour, votre carte vitale expire', 'Ciao mamma, ho un nuovo numero',
  'Je pakket kan niet worden bezorgd', 'Hoi mam, dit is mijn nieuwe nummer', 'Paczka czeka na dopłatę', 'Tahniah! Anda memenangi hadiah', 'Nanalo ka ng premyo, i-click ito', 'Bijli bill bharo warna light kat jayegi', 'Jaldi OTP bhejo varna account block'
]) test(`can’t read it, so never a sheep: ${t}`, () => { const x = r(t); assert.equal(x.foreign, true); assert.notEqual(x.verdict, 'clear'); });
for (const t of ['Bins out tonight', 'Happy birthday José!', 'Meet at Café de Paris, 7pm', 'Lunch in La Rochelle was lovely', 'Die Hard is on at 9', 'Band practice moved, main hall now', 'Dosa and chai at Priya’s?', 'Running late', 'Gracias! See you there', 'Taco Tuesday tonight?', 'Flat white, no sugar', 'Paella night at Marta’s', 'Pick up paneer and dal', 'Landed safely in São Paulo', 'Cricket called off, rain', 'Grandma’s ninetieth on Sunday', 'Got the job!!', 'Lasagne, salad, garlic bread', 'lol nah gonna crash early', 'Fancy a pint?', 'Granny Smiths, spinach, hummus', 'Barbecue at Dave’s, bring burgers', 'Mehndi is at 4, sangeet at 7'])
  test(`still reads as English: ${t}`, () => assert.equal(r(t).foreign, false));

// ---------- a real bill can be cleared by honest answers: [wants something, surprise or never met, bad if you wait] ----------
const bill = r('Hart Plumbing: invoice 2231 for £180 is due on 9 January. Thank you for your custom.');
const overdue = r('Sam, your account with Hart Plumbing has an overdue balance of $120. Services may be paused if it isn’t settled by March 10.');
for (const [name, res, ai, answers, want] of [
  ['nothing answered yet', bill, null, [], 'stranger'],
  ['expected, no rush', bill, null, [undefined, false, false], 'clear'],
  ['expected, no rush, all three answered', bill, null, [true, false, false], 'clear'],
  ['expected, one question left', bill, null, [undefined, false], 'stranger'],
  ['a surprise', bill, null, [undefined, true], 'wolf'],
  ['known sender, but rushing you', overdue, null, [undefined, false, true], 'stranger'],
  ['rushing you, sender not answered', overdue, null, [undefined, undefined, true], 'wolf'],
  ['expected, but Claude says scam', bill, 'scam', [undefined, false, false], 'wolf'],
  ['expected, but Claude is unsure', bill, 'unsure', [undefined, false, false], 'fog']
]) test(`answers: ${name}`, () => assert.equal(E.decide(res, ai, answers), want));
test('answers never clear a message with odd wording', () => assert.equal(E.decide(r('Hey is this Anna? Lily gave me your contact'), null, [false, false, false]), 'fog'));

// ---------- things that aren't asks ----------
for (const t of ['You’re invited to Maya’s 5th birthday party, Sunday 2pm', 'Just sent you a photo of the cat on WhatsApp haha'])
  test(`wants nothing: ${t}`, () => assert.deepEqual(r(t).wants.map(w => w.id), []));

// ---------- on the phone ----------
test('every demand on a call has an answer, words to say and a way forward', () => {
  assert.ok(C.CALLS.length >= 8);
  for (const c of C.CALLS) {
    assert.ok(c.id && c.label && c.why && c.say, c.id);
    assert.ok(c.label.length <= 42, `${c.id}: too long to read in a hurry`);
    assert.ok(c.why.length <= 170, `${c.id}: why is ${c.why.length} long`);
    if (c.type) assert.ok(C.TYPES[c.type], c.id);
    if (c.plan) assert.ok(C.PLANS.some(p => p.id === c.plan), c.id);
  }
  assert.equal(new Set(C.CALLS.map(c => c.id)).size, C.CALLS.length);
  assert.deepEqual(C.CALLS.filter(c => !c.type).map(c => c.id), ['family', 'details', 'else'], 'these could be real calls, so they are never called a wolf');
});
test('every country says how to report a call', () => { for (const [k, c] of Object.entries(C.COUNTRIES)) assert.ok(c.reportCall, k); });

// ---------- practice ----------
test('each round deals 8 different knocks, always with 3 genuine ones', () => {
  for (let i = 0; i < 200; i++) {
    const o = C.deal(); assert.equal(o.length, 8); assert.equal(new Set(o).size, 8);
    assert.equal(o.filter(n => !C.PRACTICE[n].wolf).length, 3);
  }
});
test('there is enough practice for a second round to feel new', () => assert.ok(C.PRACTICE.length >= 16));
