// What a message asks of you, and who the peephole shows once everything is known.
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('./engine.js');
const wants = t => E.analyse(t).wants.map(w => w.id);

const asks = [
  ['Hello neighbour, we have tarmac left over. £400 cash if you decide this morning', 'money'],
  ['The puppy is ready but needs a travel crate first, £180 refundable on arrival', 'money'],
  ['New payee for your rent: Oakfield Lettings, IBAN GB29NWBK60161331926819', 'money'],
  ['Take a look at this when you can: m4v8.com/k2', 'link'],
  ['Before I bring the dog home, tell me the PIN on the gate', 'code'],
  ['We are doing a survey. Tell us your birthdays and which bank you use', 'details'],
  ['An engineer will ring at 3pm, please be near your computer', 'call'],
  ['Ring me back on 0113 496 0182', 'call'],
  ['He wants to talk privately, please don’t tell anyone', 'quiet']
];
for (const [t, id] of asks) test(`wants ${id}: ${t.slice(0, 50)}`, () => assert.ok(wants(t).includes(id), wants(t).join()));
for (const t of ['Your order has been delivered. Enjoy!', 'See you at 5, I’ll bring the cake', 'Your payment of $40 has been received. No further action needed.', 'Your verification code is 552901. Don’t share it with anyone.', 'Track your parcel at royalmail.com/track'])
  test(`wants nothing: ${t.slice(0, 44)}`, () => assert.deepEqual(wants(t), []));
test('each want says where it was found', () => {
  const t = 'Pay £40 at m4v8.com/k2'; for (const w of E.analyse(t).wants) { assert.ok(w.says); assert.ok(t.slice(...w.span).trim()); }
});

const r = t => E.analyse(t), plain = r('See you at 5, I’ll bring the cake'), ask = r('£400 cash if you decide this morning'), fog = r('Hey is this Anna? Lily gave me your contact'), wolf = r('Reply with the 6-digit code we just sent you');
const table = [
  ['nothing odd, wants nothing', plain, null, [], 'clear'],
  ['nothing odd, but it wants something', ask, null, [], 'stranger'],
  ['one worrying answer', plain, null, [true], 'stranger'],
  ['two worrying answers', plain, null, [true, true], 'wolf'],
  ['wants something, all three answers calm', ask, null, [false, false, false], 'clear'],
  ['wants something, Claude finds nothing', ask, 'no_signs', [], 'clear'],
  ['wants something, Claude finds nothing, one worrying answer', ask, 'no_signs', [true], 'stranger'],
  ['Claude is unsure', plain, 'unsure', [], 'fog'],
  ['Claude says scam', plain, 'scam', [], 'wolf'],
  ['odd wording stays odd even if Claude finds nothing', fog, 'no_signs', [], 'fog'],
  ['a clear scam stays one whatever Claude says', wolf, 'no_signs', [false, false, false], 'wolf']
];
for (const [name, res, ai, answers, want] of table) test(`decide: ${name}`, () => assert.equal(E.decide(res, ai, answers), want));

// known scams the final measurement showed getting past the wording rules
const known = [
  'Before I bring her home please send me the code Google just texted you so I know you’re real',
  'Mystery shoppers wanted. We’ll post you a cheque for £1,950, bank it, keep £300 and send the rest on to the store manager',
  'Your WhatsApp will stop working on this device tomorrow. Get WhatsApp Gold here: m4v8.com/k2',
  'Hi! I accidentally sent 5000 to your GPay, can you please return it?',
  'Dear winner of Kaun Banega Crorepati, your number got 25 lakh. Contact Rana Pratap Singh on WhatsApp to get your cheque',
  'Free eye test for seniors. Bring OTP that comes on your phone and thumb impression',
  'Your cousin is sending you gifts, a laptop and a gold chain. A customs officer will ring you for clearance charges, please pay',
  'Your Hulu subscription will auto-renew for $99.99. Cancel now to avoid charges: m4v8.com/k2',
  'Please be near your computer with your online banking open when the engineer rings'
];
for (const t of known) test(`not clear: ${t.slice(0, 56)}`, () => { const x = r(t); assert.notEqual(x.verdict, 'clear', `${x.score} ${x.findings.map(f => f.id)}`); });
test('"you won’t receive further texts" is not a prize', () => assert.equal(r('You’ve been unsubscribed from Elm Practice text messages. You won’t receive further texts.').verdict, 'clear'));
const asks2 = [
  ['Sow a seed of $77 and your breakthrough comes this week', 'money'],
  ['Earn by renting out your account, 500 rupees every day', 'money'],
  ['We refunded you too much. Please return the difference', 'money'],
  ['Please prove it is yours by sending a photo of your ID, front and back', 'details'],
  ['Which days is your house empty over the holidays?', 'details'],
  ['Please leave the spare key under the mat', 'details'],
  ['For your safety stay on the line', 'call'],
  ['Don’t speak to the branch staff about this', 'quiet'],
  ['Please install this so we can read the meter', 'install']
];
for (const [t, id] of asks2) test(`wants ${id}: ${t.slice(0, 50)}`, () => assert.ok(wants(t).includes(id), wants(t).join()));
for (const t of ['Your refund of £24 will be with you in 5 days. ASOS', 'Your Monzo card payment of £9.40 to Pret went through.', 'Thanks for your payment of ₹1,499 to Jio.', 'You sent £15.00 to Hannah Reed.'])
  test(`wants nothing: ${t.slice(0, 44)}`, () => assert.deepEqual(wants(t), []));
test('an app file sent in a message is a wolf', () => assert.equal(r('Traffic police: view your challan by opening RTO_Challan.apk').verdict, 'wolf'));
for (const [name, x] of Object.entries({ digits: '1'.repeat(60000), 'digits and commas': '1,'.repeat(30000), 'digits and spaces': '12 '.repeat(20000), dashes: 'a-'.repeat(30000) }))
  test(`a very long run of ${name} does not freeze the page`, () => { const s = Date.now(); E.analyse(x); const ms = Date.now() - s; assert.ok(ms < 700, `${ms} ms`); });
// classics the last measurement showed being waved through
for (const t of [
  'We have detected a virus on your computer. Do not switch it off. Ring Microsoft on 0808 157 0199',
  'I am a widow, my doctors say I have weeks to live and I want to leave my estate to a good person',
  'Your SIM KYC is incomplete and your service will stop tonight. Speak to our officer 55500 11299',
  'I need something handled discreetly before the meeting, are you at your desk?'
]) test(`not clear: ${t.slice(0, 56)}`, () => assert.notEqual(E.decide(r(t), null, []), 'clear', r(t).findings.map(f => f.id).join()));
for (const [t, id] of [['Will an adult be home alone tomorrow?', 'details'], ['Do you use Telegram? I am hardly ever on here', 'call']])
  test(`wants ${id}: ${t.slice(0, 50)}`, () => assert.ok(wants(t).includes(id), wants(t).join()));
for (const t of ['The virus going round school has got Ben too, back Monday', 'Grandad left the house to Mum in his will', 'Are you at your desk? Lunch?', 'Bus service will stop at 10 tonight because of the snow'])
  test(`still fine: ${t.slice(0, 44)}`, () => assert.equal(E.decide(r(t), null, []), 'clear', r(t).findings.map(f => f.id).join()));
test('a virus warning with a phone number is a wolf', () => assert.equal(r('We have detected a virus on your computer. Do not switch it off. Ring Microsoft on 0808 157 0199').verdict, 'wolf'));
