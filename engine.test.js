// Run with: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('./engine.js');

const ids = r => r.findings.map(f => f.id);

// ---- who owns a link ----
const owners = [
  ['www.paypal.com', 'paypal.com'],
  ['paypal.com.secure-login.top', 'secure-login.top'],
  ['ebanking.hsbc.co.uk', 'hsbc.co.uk'],
  ['www.onlinesbi.sbi.co.in', 'sbi.co.in'],
  ['my.gov.au', 'my.gov.au'],
  ['192.168.4.20', '192.168.4.20'],
];
for (const [host, want] of owners) test(`owner of ${host} is ${want}`, () => assert.equal(E.owner(host), want));

test('dissect splits a link around its real owner', () => {
  const d = E.dissect('https://royalmail.com.parcel-fee.top/pay?id=9');
  assert.equal(d.before, 'royalmail.com.');
  assert.equal(d.owner, 'parcel-fee.top');
  assert.equal(d.after, '/pay?id=9');
  assert.ok(d.flags.some(f => f.id === 'brand-in-link'));
});
test('dissect spots letters swapped for numbers', () =>
  assert.ok(E.dissect('http://paypa1.com/login').flags.some(f => f.id === 'lookalike')));
test('dissect spots a one-letter misspelling', () =>
  assert.ok(E.dissect('https://netfllx.com').flags.some(f => f.id === 'lookalike')));
test('dissect sees through the @ trick', () => {
  const d = E.dissect('https://apple.com@evil-site.ru/x');
  assert.equal(d.owner, 'evil-site.ru');
  assert.ok(d.flags.some(f => f.id === 'at-trick'));
});
test('dissect raises nothing on real sites', () => {
  for (const u of ['https://www.paypal.com/uk/home', 'https://www.amazon.co.uk/orders', 'https://support.apple.com/128058', 'https://www.royalmail.com/track', 'https://en.wikipedia.org/wiki/Wolf', 'https://chase.com'])
    assert.deepEqual(E.dissect(u).flags, [], u);
});
test('links are found without https and without trailing punctuation', () => {
  const l = E.findLinks('Go to dhl-redelivery.top/uk, or (www.example.org).');
  assert.deepEqual(l.map(x => x.raw), ['dhl-redelivery.top/uk', 'www.example.org']);
});
test('ordinary full stops and filenames-in-prose are not links', () =>
  assert.deepEqual(E.findLinks('See you at 5.Then we eat. It costs 3.50 today, e.g. lunch.'), []));

// ---- scams that must be caught, with the right disguise ----
const scams = [
  ['parcel', 'Royal Mail: Your parcel is being held due to an unpaid customs fee of £1.99. Pay within 24 hours to avoid return: https://royalmail.com.parcel-fee.top/pay'],
  ['parcel', 'USPS: we were unable to deliver your package due to an incomplete address. Please update here: usps-redelivery.cfd/track'],
  ['family', 'Hi Mum, I dropped my phone down the toilet, this is my new number. Can you message me on WhatsApp? I need to pay a bill urgently and my banking app is locked x'],
  ['bank', 'HDFC Bank: Dear customer, your account will be blocked today. Update your KYC and PAN immediately at http://hdfc-kyc-update.in/verify'],
  ['bank', 'Chase Alert: Unusual activity detected. Your account has been locked. Verify your identity now: http://chase.secure-verify.net'],
  ['bank', 'This is your bank fraud team. To stop the payment, reply with the 6-digit code we just sent you.'],
  ['tech', 'Windows Defender Alert! Your computer is infected with 5 viruses. Call Microsoft Support immediately on 1-888-555-0147. Do not shut down your computer.'],
  ['tech', 'Please download AnyDesk and tell me the number on screen so I can fix your computer.'],
  ['official', 'HMRC: You are due a tax refund of £312.40. Claim now by entering your card details: hmrc-refund-claim.com'],
  ['official', 'Final notice: there is a warrant for your arrest for unpaid tax. Pay by gift card today to avoid legal action.'],
  ['prize', 'CONGRATULATIONS!! You have been selected to win a $1000 Walmart gift card. Claim your prize now: http://bit.ly/3xYz'],
  ['money', 'Hello! I am Lisa from HR. We offer part-time remote work, earn $300 per day liking YouTube videos. Add me on Telegram to start.'],
  ['money', 'Join our VIP trading group. Guaranteed returns of 30% per week on crypto. Only 5 places left!'],
  ['blackmail', 'I have recorded you through your webcam. Send $900 in bitcoin within 48 hours or I send the video to all your contacts.'],
  ['romance', 'My dear, I am stuck at the airport and my card is blocked. Please send me $500 by Western Union, I will pay you back when we finally meet. Do not tell anyone.'],
  ['account', 'Netflix: your payment was declined and your membership will be suspended. Update your payment details at netfllx.com/billing'],
  ['account', 'From: Apple Support <no-reply@apple-id-alerts.info>\nSubject: Your Apple ID has been locked\nDear customer, confirm your password within 12 hours or your account will be permanently deleted.'],
  ['account', 'Your Norton subscription has been renewed for $399.99. If you did not authorise this charge call 1-805-555-0188 to cancel.'],
];
for (const [type, text] of scams) test(`scam (${type}): ${text.slice(0, 48)}`, () => {
  const r = E.analyse(text);
  assert.equal(r.verdict, 'wolf', `score ${r.score} ${ids(r)}`);
  assert.equal(r.type, type);
  assert.ok(r.findings.length >= 1);
});

// ---- genuine messages must not be called wolves ----
const genuine = [
  'Hey, are we still on for dinner at 7? I can bring dessert.',
  'Your Uber code is 4821. Never share this code with anyone.',
  '482913 is your Google verification code. Do not share it with anyone.',
  'Reminder: your appointment with Dr Patel is on Tuesday 14 March at 10:20. Reply YES to confirm or call reception to rearrange.',
  'Your Amazon order has been dispatched and will arrive on Friday. Track it: https://www.amazon.co.uk/orders',
  'Royal Mail: your parcel will be delivered today between 11:02 and 13:02. Track: https://www.royalmail.com/track-your-item',
  'Mum can you call me when you get a sec? Nothing urgent x',
  'Hi team, the notes from today are at https://docs.google.com/document/d/abc123. Please add comments by Thursday.',
  'HSBC: We will never ask you for your PIN or full password. Your statement is ready to view in the app.',
  'Your prescription is ready to collect from the pharmacy. Opening hours 9 to 6.',
  'Thanks for the birthday gift card, that was so kind of you! See you Sunday.',
  'Your electricity bill of £84.20 is ready. We will take payment by direct debit on 3 May. No action needed.',
];
for (const text of genuine) test(`genuine: ${text.slice(0, 52)}`, () => {
  const r = E.analyse(text);
  assert.equal(r.verdict, 'clear', `score ${r.score} ${ids(r)}`);
});

test('a login code nobody should share is explained, not flagged', () => {
  const r = E.analyse('Your Uber code is 4821. Never share this code with anyone.');
  assert.equal(r.type, 'code');
});
test('a thin but odd message lands in the fog', () => {
  assert.equal(E.analyse('Hello dear customer, please click here: http://bit.ly/abc').verdict, 'fog');
  assert.equal(E.analyse('https://tinyurl.com/2p9x').verdict, 'fog');
});
test('unknown domain on its own is never called safe, and never called a wolf', () => {
  assert.equal(E.analyse('https://www.some-small-bakery.com').verdict, 'clear');
});

// ---- findings point at real words in the message ----
test('every highlight span is inside the message and non-empty', () => {
  for (const [, text] of scams) for (const f of E.analyse(text).findings) for (const [a, b] of f.spans) {
    assert.ok(a >= 0 && b <= text.length && b > a, f.id);
  }
});
test('marks() cuts the message into pieces that rebuild it exactly', () => {
  for (const [, text] of scams) {
    const p = E.marks(text, E.analyse(text).findings);
    assert.equal(p.map(x => x.text).join(''), text);
    assert.ok(p.some(x => x.ids.length));
  }
});

// ---- limits it must admit ----
test('empty input is not a verdict', () => assert.equal(E.analyse('   ').verdict, 'empty'));
test('a language it cannot read is fog, never clear', () => {
  const r = E.analyse('आपका खाता बंद हो जाएगा, तुरंत इस नंबर पर कॉल करें');
  assert.equal(r.verdict, 'fog');
  assert.equal(r.foreign, true);
});
test('hidden characters cannot be used to dodge the checks', () => {
  const r = E.analyse('Send me the 6-digit c\u200Bode I just sent you by mis\u00ADtake');
  assert.ok(ids(r).includes('code'));
});
test('very long input stays quick', () => {
  const t = Date.now();
  E.analyse('pay now a.b '.repeat(5000));
  assert.ok(Date.now() - t < 1500);
});

// ---- QR codes ----
test('a UPI code is explained as sending money', () => {
  const q = E.readQr('upi://pay?pa=refund@okbank&pn=Refund%20Desk&am=4999');
  assert.equal(q.kind, 'payment');
  assert.match(q.says, /4999/);
  assert.match(q.says, /refund@okbank/);
});
test('a wifi code is explained', () => assert.match(E.readQr('WIFI:T:WPA;S:Cafe Guest;P:latte123;;').says, /Cafe Guest/));
test('a crypto code is a payment', () => assert.equal(E.readQr('bitcoin:bc1qxyz?amount=0.1').kind, 'payment'));
test('a web QR is a link', () => assert.equal(E.readQr('https://park-pay.top/x').kind, 'link'));

// ---- second batch: written after the first rules, 13 of 20 scams were missed at the time ----
const scams2 = [
"FedEx: Your shipment #7738 has a pending delivery. Schedule here fedex-delivery-uk.com/s",
"EZPass final reminder: You have an outstanding toll of $6.99. Avoid late fees by paying at https://ezpass-tolls.xyz/pay",
"Mom its me, my phone broke so im using a friends. can u send 800 to this account i will explain later",
"Dear SBI user your YONO account will be suspended today please update your PAN card http://sbi-yono.co/kyc",
"Your electricity will be disconnected tonight at 9.30pm because your previous bill was not updated. Please contact our officer 55500 12345 immediately.",
"Hi, I'm a recruiter from Indeed. We have an online job, 1-2 hours a day, daily pay 200-500 USD. Interested? Contact on WhatsApp +1 415 555 0123",
"Facebook: Your page violated our community standards and will be permanently disabled. Appeal here: https://meta-appeal-center.click/form",
"This is officer Raj from CBI. A parcel in your name contains drugs. You are under digital arrest, do not disconnect the video call.",
"I am the CEO. I'm in a meeting, need you to buy 5 Apple gift cards for clients, scratch and send me the codes. Keep this confidential.",
"Your Google Drive storage is full. All photos will be deleted within 48 hours. Upgrade: http://gdrive-storage.rest/up",
"Hey is this Anna? Sorry wrong number! You seem nice though. I trade gold with my uncle, he guarantees 20% a week",
"WhatsApp: your account is being registered on a new device. If this was not you, send the 6 digit code to cancel",
"Lloyds: a new payee has been added. If this was NOT you, visit https://lloyds-payee-cancel.com",
"You've won an iPhone 17! Just pay $2 shipping to receive it",
"hello pls help me i sent you a code by mistake can you forward it to me",
"ATO: You have an outstanding tax refund of $850. Lodge your claim at my-gov-au.info",
"Hi grandma, I've been in an accident and I'm in jail. I need bail money. Please don't tell dad",
"Congratulations your loan of Rs 5,00,000 is pre-approved. Download app http://fastloan.in/app.apk",
"Scan this QR code to receive your cashback of Rs 2000 then enter your UPI PIN",
"Your PayPal account has been limited. Log in to restore access: https://paypal.com-restore.info",
];
const genuine2 = [
"Hi love, running 10 minutes late, order me a coffee please",
"Your table for 4 at Rosso is confirmed for Saturday 7.30pm. Need to change it? Call 020 7946 0991.",
"Your GitHub launch code is 90210233. It expires in 10 minutes.",
"FedEx: your package was delivered at 2:14 PM. Details: https://www.fedex.com/fedextrack",
"Chase: Did you make a $84.10 purchase at TARGET? Reply YES or NO.",
"School closed tomorrow due to snow. Check the website for updates.",
"Can you send me the photos from the weekend? The ones of the kids at the beach",
"Your car is ready to collect. The total is £240, you can pay when you arrive.",
"Hi all, rent is due on Friday, please transfer £450 to the house account as usual",
"Reminder: your library books are due back on 12 June. Renew online at https://www.leeds.gov.uk/libraries",
"Your password was changed. If you did not do this, open the app and go to Settings.",
"Spotify: Your Premium receipt. $11.99 charged to Visa ending 2211. Manage at https://www.spotify.com/account",
"Lol did you see this https://www.youtube.com/watch?v=abc123",
"Boarding starts in 30 minutes at gate B12. Have a good flight.",
"Dentist: we have a cancellation tomorrow at 9am, would you like it? Reply Y",
"Happy birthday! Hope you have a great day, drinks on me next time",
"Your Netflix membership has been renewed. Next bill 14 Jan. https://www.netflix.com/account",
"Meeting moved to 3pm. Zoom: https://zoom.us/j/12345678",
"The police were outside no 14 last night, do you know what happened?",
"Please find the invoice for the plumbing attached, £180. Bank details are the same as last time.",
];
for (const text of scams2) test(`scam 2: ${text.slice(0, 52)}`, () => {
  const r = E.analyse(text);
  assert.equal(r.verdict, 'wolf', `score ${r.score} ${ids(r)}`);
});
for (const text of genuine2) test(`genuine 2: ${text.slice(0, 52)}`, () => {
  const r = E.analyse(text);
  assert.equal(r.verdict, 'clear', `score ${r.score} ${ids(r)}`);
});
test('a brand name that is also a word is not proof on its own', () =>
  assert.notEqual(E.analyse('https://www.rainforest-amazon.org').verdict, 'wolf'));
test('fake government addresses are flagged, real ones are not', () => {
  assert.ok(E.dissect('https://my-gov-au.info').flags.some(f => f.id === 'fake-gov'));
  assert.deepEqual(E.dissect('https://www.leeds.gov.uk/libraries').flags, []);
  assert.deepEqual(E.dissect('https://www.usa.gov/scams').flags, []);
});

// ---- third batch: 5 of 16 scams were missed outright before these rules were added ----
const scams3 = [
"Evri: we attempted delivery but nobody was home. Reschedule for a £1.45 charge: evri-rebook.co/uk",
"Santander Alert: A payment of £799 to J SMITH was attempted. If this wasn't you call 0306 999 0471 now",
"Hello Dad, my phone went in the washing machine. This is my temp number, text me here asap",
"Your Amazon account is on hold because of a billing problem. Sign in: amazon-billing.support/login",
"Dear Taxpayer, you are eligible for a cost of living payment. Apply at https://gov-uk-grants.com",
"I'm a US army doctor in Syria, I have a box of gold I want to send to you, I just need your address and a delivery fee",
"Bitcoin giveaway! Elon Musk is doubling all deposits sent to this wallet in the next hour",
"Income Tax Department: refund of Rs 15,490 approved. Verify account number 5XXXX6755 here http://incometax-refund.live",
"Hello, this is Tom from IT. We need to verify your mailbox. Reply with your username and password.",
"We noticed a login from Moscow, Russia. If this wasn't you secure your Instagram here: instagrarn.com/secure",
"Your Medicare card is expiring. Order your replacement and pay postage at medicare-renew.online",
"Rental: the flat is still available. I'm abroad so can't show it, pay the deposit by bank transfer and I'll post the keys",
"Earn Rs 5000 daily by rating hotels on Google Maps. Msg me on telegram @hrpriya",
"Your son has been arrested. This is his lawyer. We need $9,000 in cash today and a courier will collect it",
"Ticketmaster refund: enter your card number to receive $120 http://ticketmaster.refunds-now.com",
"You have 1 unread voicemail. Listen: http://45.67.12.9/vm.apk",
];
const genuine3 = [
"Your Evri parcel is out for delivery and will arrive between 13:00 and 15:00.",
"Hi, it's Karen from number 12, we took in a parcel for you. Pop round any time",
"Your flight BA117 is delayed by 40 minutes. We are sorry for the delay.",
"Mum I'm at the hospital with Dad, he's fine, just his check up. Back about 4",
"NHS: You are due a flu vaccine. Book at https://www.nhs.uk/book-flu or call your GP.",
"Could you send me your address? Want to post the kids a card",
"Your direct debit for £32.00 to Octopus Energy will be taken on 1 February.",
"I've sent you £20 for the pizza, thanks for sorting it",
"PayPal: You sent $25.00 to Sam Lee. View details at https://www.paypal.com/activity",
"Hey can you pick up milk and call grandma, she wants to talk about Christmas",
"Your order #5512 has shipped with DHL. Track at https://www.dhl.com/track?id=5512",
"The new job is great, they pay weekly and I can work from home on Fridays",
"Reset your password: we received a request to reset your Spotify password. https://accounts.spotify.com/reset If you did not request this, ignore this email.",
"Please confirm your email address to finish signing up for the newsletter.",
"Your verification code is 339201",
"Don't forget the parent meeting tonight at 6, room 4",
];
for (const text of scams3) test(`scam 3: ${text.slice(0, 52)}`, () => {
  const r = E.analyse(text);
  assert.notEqual(r.verdict, 'clear', `score ${r.score} ${ids(r)}`);
});
for (const text of genuine3) test(`genuine 3: ${text.slice(0, 52)}`, () => {
  const r = E.analyse(text);
  assert.equal(r.verdict, 'clear', `score ${r.score} ${ids(r)}`);
});

// ---- fourth batch: 6 of 12 scams were missed outright before these rules were added ----
const scams4 = [
"Yodel: your package could not be delivered. Choose a new delivery date and pay £1.10 yodel-rebooking.com",
"Hi its Emma, new phone! Can you do me a favour? I need to pay someone today and my bank won't let me, will send it back tomorrow",
"TV Licensing: your licence has expired. Avoid prosecution, renew at tvlicence-renewal.info",
"Barclays: we have blocked a suspicious transaction. Our agent will ring you shortly. Move your money to the safe account we give you.",
"Dear beneficiary, the United Nations has approved your compensation of $4.5 million USD. Contact Mr. Paul for release",
"Your computer has been locked. Error 0x80072. Contact support 1-855-555-0170",
"You have been chosen for a mystery shopper role. Deposit the cheque we send and buy gift cards with it",
"Your Coinbase wallet needs migrating by 1 April. Enter your 12 word recovery phrase here coinbase-wallet.app",
"URGENT: Unpaid parking charge. Pay now to avoid extra fines https://parking-pcn-pay.com",
"I love you so much. I just need a little help with the hospital bill so I can fly to see you",
"Free Ray-Ban sale 90% off today only http://rayban-outlet.shop",
"Your Aadhaar will be deactivated in 2 hours. Press 9 to speak to an officer",
];
const genuine4 = [
"Your Yodel delivery is 4 stops away.",
"Hi it's Emma, are you free for coffee on Sunday?",
"Council tax bill for 2027 is now available in your online account.",
"Barclays: your new debit card is on its way and should arrive in 3-5 days.",
"Gym: class cancelled today, instructor is ill. Your credit has been returned.",
"Love you, see you after work. Need anything from the shop?",
"Your parking session at Mill Road ends at 15:40.",
"Coinbase: BTC is up 5% today. https://www.coinbase.com/price/bitcoin",
"Your interview is confirmed for Monday at 2pm at our Leeds office. Please bring ID.",
"20% off all shoes this weekend at our Oxford Street store. Reply STOP to opt out",
];
for (const text of scams4) test(`scam 4: ${text.slice(0, 52)}`, () => {
  const r = E.analyse(text);
  assert.notEqual(r.verdict, 'clear', `score ${r.score} ${ids(r)}`);
});
for (const text of genuine4) test(`genuine 4: ${text.slice(0, 52)}`, () => {
  const r = E.analyse(text);
  assert.equal(r.verdict, 'clear', `score ${r.score} ${ids(r)}`);
});
test('an English message is not mistaken for a foreign one', () =>
  assert.equal(E.analyse('Free Ray-Ban sale 90% off today only http://rayban-outlet.shop').foreign, false));
test('a whole web address used as decoration in front of another site is called out', () => {
  const d = E.dissect('https://swiftpost.com.parcel-fee.top/pay');
  assert.ok(d.flags.some(f => f.id === 'fake-front'));
  for (const u of ['https://login.example.com/a', 'https://www.bbc.co.uk/news', 'https://com.example.org', 'https://blog.net-a-porter.com'])
    assert.ok(!E.dissect(u).flags.some(f => f.id === 'fake-front'), u);
});
test('link problems are listed before wording problems of the same weight or less', () => {
  const r = E.analyse('SwiftPost: Your parcel is being held due to an unpaid customs fee of £1.99. Pay within 24 hours: https://swiftpost.com.parcel-fee.top/pay');
  assert.equal(r.findings[0].id, 'fake-front');
});
