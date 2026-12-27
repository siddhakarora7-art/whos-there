// The iPhone and Android apps carry this same page inside them, with a small bridge to the phone.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Engine = require('./engine.js');
const { installWords } = require('./content.js');
const read = f => fs.readFileSync(`${__dirname}/${f}`, 'utf8');
const files = () => read('app-files.txt').split('\n').map(s => s.trim()).filter(Boolean);

test('the page asks nobody else for anything', () => {
  for (const f of ['index.html', 'style.css', 'app.js', 'sw.js']) {
    const outside = read(f).split('\n').filter(l => !/og:image/.test(l)).join('\n').match(/https?:\/\/[^\s"'`)]+/g) || [];
    assert.deepEqual(outside, [], f);
  }
});
test('the phone apps carry every file the page uses', () => {
  const used = [...read('index.html').matchAll(/(?:src|href)="([\w./-]+\.(?:js|css|png|svg|woff2))"/g), ...read('style.css').matchAll(/url\(([\w./-]+)\)/g), ...read('app.js').matchAll(/'((?:vendor|fonts)\/[\w./-]+)'/g)].map(m => m[1]);
  assert.ok(used.length >= 11, used.join());
  for (const u of used) assert.ok(files().includes(u), `${u} isn’t in app-files.txt`);
  for (const f of files()) assert.ok(fs.existsSync(`${__dirname}/${f}`), `${f} is missing`);
});
test('older phones get their colours too', () => assert.doesNotMatch(read('style.css'), /light-dark\(/));
test('the store apps don’t tell you to install the app', () => assert.equal(installWords({ inApp: true, device: 'iphone' }), null));

// ---------- words read off a screenshot ----------
const { fromPicture } = Engine;
test('short lines become one message', () => assert.equal(fromPicture('Your parcel is held.\nPay the £1.99 fee\nnow or it will be returned'), 'Your parcel is held. Pay the £1.99 fee now or it will be returned'));
test('a link split over two lines is mended', () => {
  assert.equal(fromPicture('Pay here https://royalmail-\nredelivery.top/pay today'), 'Pay here https://royalmail-redelivery.top/pay today');
  assert.equal(fromPicture('Pay here https://royalmail\nredelivery.top/pay today'), 'Pay here https://royalmailredelivery.top/pay today');
  assert.equal(fromPicture('Track it: www.post.example/\ntrack?id=4'), 'Track it: www.post.example/track?id=4');
});
test('an ordinary next line isn’t stuck to a finished link', () => assert.equal(fromPicture('See https://www.bbc.co.uk/news\nfor more'), 'See https://www.bbc.co.uk/news for more'));
test('the clock, signal and battery are left out', () => assert.equal(fromPicture('9:41\n5G\n87%\n10:32 AM\nHi Mum, it’s me'), 'Hi Mum, it’s me'));
test('a time inside the message stays', () => assert.equal(fromPicture('Dinner at 7:30 tonight?'), 'Dinner at 7:30 tonight?'));
test('no words means no message', () => { for (const t of ['', '\n \n', '9:41\n87%', null, undefined]) assert.equal(fromPicture(t), ''); });
test('a scam in a screenshot is still a scam', () => {
  const r = Engine.analyse(fromPicture('9:41\n100%\nRoyal Mail: your parcel is\nheld. Pay the £1.99 fee now\nor it will be returned\nhttps://royalmail-\nredelivery.top/pay'));
  assert.equal(r.verdict, 'wolf'); assert.equal(r.type, 'parcel');
});
test('letters misread as Russian or Greek twins are put right, since a picture can’t show the difference', () => {
  assert.equal(fromPicture('Update КYС now'), 'Update KYC now');
  assert.equal(fromPicture('Your ΑTM card, Мaya'), 'Your ATM card, Maya');
});
test('a message really in Russian is left alone', () => assert.equal(fromPicture('Ваш счёт заблокирован, срочно\nпозвоните нам'), 'Ваш счёт заблокирован, срочно позвоните нам'));
test('the page says where things are kept, wherever it runs', () => assert.doesNotMatch(read('app.js'), /[Kk]ept in this browser|[Ss]aved in this browser/));
test('the privacy page is one tap away, and one tap back', () => {
  assert.match(read('app.js'), /href="privacy\.html"/); assert.ok(files().includes('privacy.html')); assert.match(read('privacy.html'), /class="name" href="index\.html"/);
});
test('slashes misread as the letter l are put right in links', () => {
  assert.equal(fromPicture('or it will be returned: https:/l\nswiftpost-redelivery.top/pay'), 'or it will be returned: https://swiftpost-redelivery.top/pay');
  for (const bad of ['https:/l', 'https:ll', 'https:l/', 'https:/I', 'https:/ /', 'https: //', 'https:/|']) assert.equal(fromPicture(`Pay at ${bad}post-fee.top/pay`), 'Pay at https://post-fee.top/pay', bad);
  assert.equal(fromPicture('Pay at https://post-fee.toplpay now'), 'Pay at https://post-fee.top/pay now');
  assert.equal(fromPicture('Pay at www.post-fee.comlpay'), 'Pay at www.post-fee.com/pay');
});
test('words and links that really have an l are left alone', () => {
  for (const t of ['See https://www.example.com/hello', 'Call me at 5: lunch is on', 'https://hello.london/tickets', 'See https://shop.example/toplist']) assert.equal(fromPicture(t), t);
});
test('on the start screen, the picture is described as an example, not a result', () => assert.match(read('app.js'), /S\.view !== 'check' \|\| S\.result \? 'Through the peephole: ' : 'An example of who might be knocking: '/));
test('moving to a new screen doesn’t draw a box around its heading', () => assert.match(read('style.css'), /h1:focus-visible\{outline:0\}/));
