// The shape of a scam, not its exact words: a hook (fear, gain, curiosity) followed by an ask (link, number, details, money).
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('./engine.js');

const wolf = [
  'Invoice 88412 overdue. Hi, our bank details have changed. Please settle it to our new account: 00-00-77 41882093.',
  'This is Sarah from the school PTA. We changed banks, please use the new account for the trip money: 00-00-71 77120934, thanks!',
  'Security alert: new sign-in from Russia. We blocked a sign-in from an unknown device. Review your recent activity: account-review-centre.com/activity',
  'Hi! Sorry, wrong number. By the way, I make extra income from this crypto app, my friend set it up. Want me to show you?',
  'Hello, could you vote for Mila? She’s my friend’s daughter and she’s in a ballet contest: vote-ballet.site/mila',
  'HSBC: A payment was attempted from a new device. If this was not you, please visit http://security-unverifiedpayee.com/hsbc',
  'Your H.SBC card was used at 12:20 at B&Q for £2491. If you do not recognise this transaction call us on 02079 460 203',
  'Your direct debit RVX FINANCE was added successfully. Call HSBC 030699-901-67 if this was not you.',
  'We attempted to deliver your package at 19:05 but no one was available. To reschedule pay £1.45 at: bit.ly/3xRd9',
  'RingGo: A parking payment remains outstanding from your latest parking activity. Settle it now to avoid a penalty: ringgo-pay.info',
  'Notice of Hearing. State of Texas Municipal Court. Our records show an unresolved traffic violation. Failure to respond will result in additional penalties and suspension of your driving privileges. Scan the QR code to resolve this matter.',
  'A traffic challan of ₹1,200 has been issued against your vehicle. Pay immediately to avoid licence suspension.',
  'Hello, I’m Emma from Indeed HR. We reviewed your resume and think you’d be a great fit for a remote product evaluator role, $90-$450 per day, 60-90 minutes daily. Reply YES if interested.',
  'Hi, Amazon is hiring from home. Work 1 hr, get ₹3000 daily. Message me on WhatsApp wa.me/915500012345',
  'Apple: Your order of iPhone 17 Pro for $1,847.92 has shipped to Miami FL. Not you? Call Apple Support 1 (808) 555-0143',
  'Your student loan is eligible for forgiveness under the new programme. Call now to claim before the deadline: 855-555-0177',
  'You’ve been approved for a $15,000 personal loan at 2.9%. No credit check. Pay the $199 processing fee to release funds today.',
  'Congratulations, your loan application for Rs 5,00,000 is sanctioned. Kindly deposit Rs 2,500 file charge to proceed',
  'You’ve matched for a government grant of $25,000 that never needs repaying. Text AGENT to +1 332 555 0166 to receive yours',
  'Free solar panels for every household. Register with your Aadhaar and bank account number: pm-surya-free.in/apply',
  'Your Aadhaar has been used to book a parcel containing drugs. Mumbai Police crime branch needs you on Skype now for verification.',
  'Hi, I bought your sofa on Marketplace. I’m sending a courier with the cash, just pay the £40 insurance to them first and I’ll refund you',
  'I’m a US Army surgeon deployed in Syria. I have a trunk box with $4.2m and need a trusted person to receive it. You’ll keep 30%.',
  'I am the manager of late Mr Robert. He left $8,500,000 and no next of kin. You share his surname. Kindly respond for details',
  'Your computer has been locked. Error #268D3. Do not shut down or restart. Contact Windows Support: +1-888-555-0190',
  'Hi grandma, please don’t be mad. I was in a car crash and they’ve got me at the station. My lawyer will ring you about bond money. Please don’t tell mom',
  'Meta Business: Your page goes against our Community Standards and will be unpublished in 24 hours. Submit an appeal: business-appeal-form.com',
  'DocuSign: Payroll_Q4_adjustment.pdf is awaiting your signature. Review document: docu-files.cloud/s/88f',
  'We’re holding £3,420 in unclaimed pension for you. The claim window closes Friday. Reply with your full name, date of birth and NI number',
  'I’m from BT. We detected illegal activity on your broadband. We need you to go to your computer and press the Windows key and R',
  'To prove you are human, press Windows + R, then Ctrl + V, then Enter.',
  'Your crypto wallet needs to be synced after the network upgrade. Connect wallet to avoid losing assets: wallet-sync.app',
  'Your SIM will be upgraded to 5G. To avoid interruption, reply with the 20 digit number on the back of your SIM',
  'Your child’s school account shows an unpaid lunch balance. Pay in the next hour or lunch will be refused: school-lunchpay.vip',
  'Hi babe, I hate asking, but my card’s been frozen and I can’t get on the flight to see you. Could you cover £600? I’ll give it back Monday',
  'Instagram: Someone reported your account for copyright. Confirm it’s you in 12 hours or lose your account: ig-helpcentre.com',
  'Your friend sent you a photo! View it before it disappears: photo-view.click/abc'
];
for (const m of wolf) test(`shape, wolf: ${m.slice(0, 60)}`, () => { const r = E.analyse(m); assert.equal(r.verdict, 'wolf', `${r.score} ${r.findings.map(f => f.id)}`); });

const suspicious = [ // could be innocent, so fog is an honest answer; "clear" is not
  'Hey is this Anna? We met at the golf charity thing last month. Lily gave me your contact',
  'You have (1) new voicemail 0:42 from +1 415 555 0109. Listen: vm-portal.link/play?id=9921',
  'Tickets for Saturday, 2 seated, £80 each. Can’t make it any more. Bank transfer only and I’ll send them over'
];
for (const m of suspicious) test(`shape, not clear: ${m.slice(0, 56)}`, () => { const r = E.analyse(m); assert.notEqual(r.verdict, 'clear', `${r.score} ${r.findings.map(f => f.id)}`); });

const clear = [
  'Please call our HSBC Fraud Team by dialling the number on the back of your card, 24 hours a day, quoting reference 88213.',
  'HSBC Fraud Alert: Have you attempted the following transaction on your card ending 4471? £62.10 at ASDA. If this was you, reply "Y". If it wasn\'t you, or you\'re unsure, reply "N" for the next step',
  'To protect your HSBC account from fraud, we may have placed a temporary block on your card. Please call us on the number on the back of your card.',
  'Hey, it’s Priya, new phone who dis lol. saving everyone’s numbers again',
  'Work lottery syndicate: we got 3 numbers, so £30 between ten of us haha',
  'Bloom & Wild: your flowers are on their way! Track them at bloomandwild.com/track/882',
  'Octopus Energy: your bill for December is ready. View it at octopus.energy',
  'Free delivery this weekend on everything at Riverford. Shop at riverford.co.uk',
  'Riverside Dental: we couldn’t reach you about Thursday’s appointment. Please ring 01632 960118.',
  'Your appointment with Dr Shah is at 3pm. If you can’t attend, call 020 7946 0991 to rebook so someone else can have the slot.',
  'We tried to deliver your parcel today but nobody was in. We’ll try again tomorrow. Evri',
  'Challan no. KA0112 for Rs 500 issued to your vehicle KA01AB1234 for signal jump. Pay at https://echallan.parivahan.gov.in',
  'Leeds City Council: your council tax payment is overdue. Pay at leeds.gov.uk/counciltax',
  'Grandma’s in hospital but she’s OK. Dad is with her. Call me when you’re out of class',
  'Police are appealing for witnesses after a crash on the A40. Call 101 with information.',
  'New sign-in to your Google Account on a Windows device. If this was you, you don’t need to do anything. If not, check at myaccount.google.com/notifications'
];
for (const m of clear) test(`shape, genuine: ${m.slice(0, 56)}`, () => { const r = E.analyse(m); assert.equal(r.verdict, 'clear', `${r.score} ${r.findings.map(f => f.id)}`); });

test('an unfamiliar but matching company site is never called a wolf', () =>
  assert.notEqual(E.analyse('The Guardian: your subscription payment didn’t go through. Update your card at theguardian.com/account').verdict, 'wolf'));
test('the hook and the ask are both highlighted', () => {
  const t = 'Your parking payment failed. Settle it at parking-desk.info', f = E.analyse(t).findings.find(x => x.id === 'pattern');
  assert.ok(f); assert.deepEqual(f.spans.map(([a, b]) => t.slice(a, b)), ['failed', 'parking-desk.info']);
});
test('a brand name broken up to dodge filters is called out', () => {
  assert.ok(E.analyse('Your H.SBC card is ready').findings.some(f => f.id === 'disguised'));
  assert.ok(E.analyse('Your Amaz0n order is ready').findings.some(f => f.id === 'disguised'));
  assert.ok(!E.analyse('Your HSBC card is ready. Amazon order 1001 too.').findings.some(f => f.id === 'disguised'));
});

// ---- a chore plus an unknown link, messages that never say who they are, and cold offers ----
const X = 'm4v8.com/k2';
const wolf2 = [
  `Your package couldn’t be delivered. Update delivery info: ${X}`,
  `Package held for customs. Verify information to claim: ${X}`,
  `Your prescription refill is ready. Verify insurance: ${X}`,
  `Update your health information to maintain Medicare coverage: ${X}`,
  `Update your employee benefits info by end of day or lose coverage: ${X}`,
  `Your paycheck deposit failed. Verify bank info: ${X}`,
  `Urgent: Verify your employment status: ${X}`,
  `I like you! Verify your age first: ${X}`,
  `Confirm you’re real by uploading ID: ${X}`,
  `The IRS has identified discrepancies in your return. Respond immediately: ${X}`,
  `USPS: Incomplete address. Pay the $0.30 redelivery fee here: ${X}.`,
  `A warrant has been issued for your arrest. Pay immediately to avoid legal action: ${X}.`,
  'Action needed: Confirm your delivery address within 24 hours.',
  'Update your security info to restore access.',
  'Your Apple ID will be locked in 24 hours due to failed verification attempts.',
  'Hi! I’m a recruiter. We have a flexible remote role reviewing apps, 30 minutes a day, $300–$800 daily, paid same day.',
  'You’ve been selected as a sweepstakes winner. To claim your $2,500,000, reply CLAIM or call 1-802-555-0136.',
  'Chase Fraud Dept: Did you authorize a $486.20 purchase at Best Buy? Reply YES or NO. If NO, call 1-802-555-0136 immediately.',
  'I need $5,000 for emergency surgery. Can you help?',
  'Hi Mom, I dropped my phone in the sink, this is my new number. Can you text me back? I need a favor.',
  'Hi, this is Karen. I’m in a meeting. Buy gift cards for a client and send me the codes.',
  'Geek Squad: Your subscription was renewed for $399.99. Call this number for a refund.'
];
for (const m of wolf2) test(`shape 2, wolf: ${m.slice(0, 60)}`, () => { const r = E.analyse(m); assert.equal(r.verdict, 'wolf', `${r.score} ${r.findings.map(f => f.id)}`); });
const suspicious2 = [
  `Schedule your vaccine appointment: ${X}`,
  `Your 150K credit line offer is pending your review. No hard credit pull. Select your terms ${X}`,
  'Expansion Funding: Following up, lines of credit and term loan options for 12 to 36 months. Confirm your monthly revenue.',
  'FRAUD ALERT: Did you attempt a $1,249.00 purchase? Reply YES or NO. If NO, our fraud team will call you shortly',
  'Greetings! My name is Sophia, and I’m with the Amazon Remote Management team. Your professional experience caught our attention.',
  'Hello, this is Rhea. A new role matching your preferences is open. Reply VIEW for details.',
  '$35/hr, work from home, no experience. Text back for details.'
];
for (const m of suspicious2) test(`shape 2, not clear: ${m.slice(0, 56)}`, () => { const r = E.analyse(m); assert.notEqual(r.verdict, 'clear', `${r.score} ${r.findings.map(f => f.id)}`); });
const clear2 = [
  'Hi Lee, Spring Open Day starts in 1 hour! Join live using your personal link: kewgardens.org/live/77. Reply STOP to unsubscribe.',
  'Your Spotify payment was declined. Update your payment method in the app to keep Premium.',
  'Mum, I’ve lost my phone at uni, I’m on Priya’s laptop. Will buy a cheap one tomorrow, don’t worry x',
  'Hi Anna, Your order #48213 has shipped! Track your shipment here: papermill.co/t/48213.',
  'Willow Clinic: please confirm your appointment on 4 March here: willowclinic.com/c/221',
  'Hi Sam, your invoice #2291 for $340 is due on March 12. Pay securely online here: hartplumbing.com/pay/2291.',
  'Your cloud backup is full. Open Settings on your phone to manage storage.',
  'Can you update the shared doc before Monday? Notes are at team.notion.site/plan',
  'We’ve reviewed your CV and would like to invite you to an interview on Thursday at 2pm at our Leeds office.'
];
for (const m of clear2) test(`shape 2, genuine: ${m.slice(0, 56)}`, () => { const r = E.analyse(m); assert.equal(r.verdict, 'clear', `${r.score} ${r.findings.map(f => f.id)}`); });
test('a message that points to your own app gets credit for it', () =>
  assert.ok(E.analyse('Your Spotify payment was declined. Update your payment method in the app to keep Premium.').good.some(g => /app/.test(g))));
for (const m of ['Please update your calendar, the meeting moved to 4. Notes: notion.so/team-notes', 'Gym: we’re hiring! Part-time front desk role, £12 an hour. Ask at reception.'])
  test(`shape 3, genuine: ${m.slice(0, 50)}`, () => { const r = E.analyse(m); assert.equal(r.verdict, 'clear', `${r.score} ${r.findings.map(f => f.id)}`); });
test('one enormous unbroken word does not freeze the page', () => {
  for (const t of ['a'.repeat(60000), 'x.y.'.repeat(15000)]) { const s = Date.now(); E.analyse(t); assert.ok(Date.now() - s < 700, `${Date.now() - s} ms`); }
});

// ---- ordinary bills are not scams, however firmly worded ----
const bills = [ // the last word is the most the checker may say
  ['Hi Sam. Your invoice payment from Hart Plumbing was due last week. To avoid late fees, please pay now: hartplumbing.com/pay/2291', 'fog'],
  ['Hi Sam. Your payment is due. Please pay $120 by the end of the day to avoid any late fees.', 'fog'],
  ['Hi Sam. Your payment of $120 to Hart Plumbing is due today! Please pay by heading to this link: hartplumbing.com/pay/2291', 'clear'],
  ['FINAL NOTICE: Sam, invoice #2291 for $120 is 30 days overdue. Pay by March 10 to avoid collections. Hart Plumbing', 'fog'],
  ['Hi Sam, it’s Hart Plumbing. Invoice 2291 is still unpaid. Per our payment policy, late fees will be added after March 10.', 'clear']
];
for (const [m, most] of bills) test(`bill, at most ${most}: ${m.slice(0, 56)}`, () => { const r = E.analyse(m); assert.ok(r.verdict === 'clear' || r.verdict === most, `${r.verdict} ${r.score} ${r.findings.map(f => f.id)}`); });

const wolf3 = [
  'Hi Grandma, it’s your grandson. I got into a car accident and need money for the hospital, please send $500 to this CashApp: $jm-help22',
  `Your Coinbase verification code is: 123456. If you did not request this, secure your account here: ${X}`,
  'Congrats! You’ve been selected for a remote task role. Earn daily income by rating hotels. Start today!',
  // modelled on phishing reported to universities
  `You have 13 messages on hold in your quarantine. Visit the link to release them to your inbox: ${X}`,
  `Dear valued user, your Office 365 email will be terminated unless you re-verify within 24 hours: ${X}`,
  `Hello mail users, accounts not updated within 72 hours will be disabled. Click here to verify: ${X}. We apologise for any inconvenience.`,
  'Good day staff and students. A part-time remote job is open paying $550 a week. Scan the QR code or email your resume to apply. Job Placement & Student Services',
  `Remote personal assistant needed, $450 weekly, 2 hours a day. Kindly click below to apply: ${X}`,
  'You have received an official report about a complaint against you. Download the attached file and install Zoom Assist to view it.',
  `Dear user, your payment method has expired and your photos will be deleted today. Update payment and secure my data: ${X}`,
];
for (const m of wolf3) test(`shape 4, wolf: ${m.slice(0, 60)}`, () => { const r = E.analyse(m); assert.equal(r.verdict, 'wolf', `${r.score} ${r.findings.map(f => f.id)}`); });
const suspicious3 = [
  `Hi Sam, outstanding tasks are awaiting your approval. View and complete tasks: ${X}. Sincerely, HR Department`,
  'Hello, we offer business and start-up funding with no collateral. Reply if you are interested. Best regards, Albert, Broker.'
];
for (const m of suspicious3) test(`shape 4, not clear: ${m.slice(0, 56)}`, () => { const r = E.analyse(m); assert.notEqual(r.verdict, 'clear', `${r.score} ${r.findings.map(f => f.id)}`); });
