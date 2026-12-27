// The checking engine. Runs entirely on the device: no network, no storage.
// analyse(text) -> { verdict: wolf | fog | clear | empty, type, score, findings, links, good, foreign }
(function (root) {
  'use strict';

  // ---------- who owns a web address ----------
  const TWO_PART = new Set(('co.uk org.uk ac.uk gov.uk nhs.uk me.uk ltd.uk plc.uk police.uk co.in net.in org.in gov.in ac.in nic.in firm.in gen.in ' +
    'com.au net.au org.au gov.au edu.au id.au co.nz net.nz org.nz govt.nz co.za org.za gov.za com.br gov.br com.mx com.sg gov.sg com.my com.hk com.tr com.cn ' +
    'co.jp ne.jp or.jp go.jp co.kr co.id co.th com.ph com.pk gov.pk com.bd com.ng gov.ng co.ke com.gh com.ar com.co com.ua com.eg com.sa co.il').split(' '));
  const isIp = h => /^\d{1,3}(\.\d{1,3}){3}$/.test(h);

  function owner(host) {
    host = host.toLowerCase().replace(/\.$/, '');
    if (isIp(host)) return host;
    const p = host.split('.');
    if (p.length <= 2) return host;
    return p.slice(TWO_PART.has(p.slice(-2).join('.')) ? -3 : -2).join('.');
  }

  // name, words that mean it in prose, tokens to look for in addresses, its real domains, the costume it lends a scam
  const B = (name, type, tokens, domains, words) => ({ name, type, tokens: tokens.split(' '), domains: domains.split(' '), words: new RegExp('\\b(' + (words || tokens.replace(/ /g, '|')) + ')\\b', 'i') });
  const BRANDS = [
    B('PayPal', 'bank', 'paypal', 'paypal.com paypal.me paypalobjects.com'),
    B('Chase', 'bank', 'chase', 'chase.com', 'chase (?:bank|alert|fraud|online|card)|jpmorgan'),
    B('Bank of America', 'bank', 'bankofamerica bofa', 'bankofamerica.com bofa.com', 'bank of america|bofa'),
    B('Wells Fargo', 'bank', 'wellsfargo', 'wellsfargo.com wf.com', 'wells fargo'),
    B('Citibank', 'bank', 'citibank citi', 'citi.com citibank.com', 'citibank|citi'),
    B('Capital One', 'bank', 'capitalone', 'capitalone.com', 'capital one'),
    B('HSBC', 'bank', 'hsbc', 'hsbc.com hsbc.co.uk hsbc.co.in hsbc.com.au hsbc.ca'),
    B('Barclays', 'bank', 'barclays', 'barclays.co.uk barclays.com'),
    B('Lloyds', 'bank', 'lloyds lloydsbank', 'lloydsbank.com lloydsbank.co.uk lloydsbankinggroup.com'),
    B('NatWest', 'bank', 'natwest', 'natwest.com natwestgroup.com'),
    B('Santander', 'bank', 'santander', 'santander.co.uk santander.com santanderbank.com'),
    B('Monzo', 'bank', 'monzo', 'monzo.com'),
    B('Revolut', 'bank', 'revolut', 'revolut.com revolut.me'),
    B('HDFC Bank', 'bank', 'hdfc hdfcbank', 'hdfcbank.com hdfcbank.net hdfc.com hdfcbank.bank.in hdfc.bank.in'),
    B('ICICI Bank', 'bank', 'icici icicibank', 'icicibank.com icici.com icici.bank.in'),
    B('SBI', 'bank', 'sbi onlinesbi', 'sbi.co.in onlinesbi.sbi sbi.bank.in onlinesbi.com sbicard.com'),
    B('Axis Bank', 'bank', 'axisbank', 'axisbank.com axis.bank.in', 'axis bank'),
    B('Paytm', 'bank', 'paytm', 'paytm.com paytm.in'),
    B('PhonePe', 'bank', 'phonepe', 'phonepe.com'),
    B('CommBank', 'bank', 'commbank', 'commbank.com.au'),
    B('Coinbase', 'bank', 'coinbase', 'coinbase.com'),
    B('Binance', 'bank', 'binance', 'binance.com'),
    B('Royal Mail', 'parcel', 'royalmail', 'royalmail.com', 'royal ?mail'),
    B('USPS', 'parcel', 'usps', 'usps.com usps.gov'),
    B('UPS', 'parcel', 'ups', 'ups.com'),
    B('FedEx', 'parcel', 'fedex', 'fedex.com'),
    B('DHL', 'parcel', 'dhl', 'dhl.com dhl.de dhl.co.uk'),
    B('Evri', 'parcel', 'evri', 'evri.com'),
    B('Yodel', 'parcel', 'yodel', 'yodel.co.uk yodeldirect.co.uk'),
    B('DPD', 'parcel', 'dpd', 'dpd.co.uk dpd.com dpd.de'),
    B('India Post', 'parcel', 'indiapost', 'indiapost.gov.in', 'india post'),
    B('Australia Post', 'parcel', 'auspost', 'auspost.com.au', 'aus(?:tralia )?post'),
    B('Canada Post', 'parcel', 'canadapost', 'canadapost.ca canadapost-postescanada.ca', 'canada post'),
    B('HMRC', 'official', 'hmrc', 'gov.uk'),
    B('DVLA', 'official', 'dvla', 'gov.uk'),
    B('IRS', 'official', 'irs', 'irs.gov'),
    B('Social Security', 'official', 'ssa', 'ssa.gov', 'social security'),
    B('myGov', 'official', 'mygov', 'my.gov.au mygov.in'),
    B('ATO', 'official', 'ato', 'ato.gov.au'),
    B('E-ZPass', 'official', 'ezpass ezpassny', 'e-zpassny.com ezpassnj.com e-zpassiag.com ezpassva.com ezpassmd.com', 'e-?z ?pass'),
    B('NHS', 'official', 'nhs', 'nhs.uk nhs.net gov.uk'),
    B('Amazon', 'account', 'amazon', 'amazon.* amzn.to amzn.eu amzn.in a.co amazonaws.com aboutamazon.com'),
    B('Apple', 'account', 'apple icloud appleid', 'apple.com icloud.com apple.co', 'apple (?:id|account|support|pay|store)|icloud'),
    B('Netflix', 'account', 'netflix', 'netflix.com'),
    B('Microsoft', 'tech', 'microsoft windows outlook office365', 'microsoft.com live.com outlook.com office.com microsoftonline.com windows.com office365.com', 'microsoft|windows (?:defender|support|security)|outlook'),
    B('Google', 'account', 'google gmail', 'google.* gmail.com goo.gl g.co youtube.com withgoogle.com googleblog.com blog.google', 'google|gmail'),
    B('Facebook', 'account', 'facebook', 'facebook.com fb.com fb.me meta.com facebookmail.com messenger.com'),
    B('Instagram', 'account', 'instagram', 'instagram.com ig.me'),
    B('WhatsApp', 'account', 'whatsapp', 'whatsapp.com wa.me whatsapp.net', 'whatsapp (?:support|team|security)'),
    B('Norton', 'account', 'norton', 'norton.com', 'norton'),
    B('McAfee', 'account', 'mcafee', 'mcafee.com'),
    B('Geek Squad', 'account', 'geeksquad', 'geeksquad.com bestbuy.com', 'geek squad'),
    B('Spotify', 'account', 'spotify', 'spotify.com'),
    B('LinkedIn', 'account', 'linkedin', 'linkedin.com lnkd.in'),
    B('eBay', 'account', 'ebay', 'ebay.*'),
    B('Ticketmaster', 'account', 'ticketmaster', 'ticketmaster.com ticketmaster.co.uk ticketmaster.ca ticketmaster.com.au'),
    B('Medicare', 'official', 'medicare', 'medicare.gov servicesaustralia.gov.au'),
    B('Walmart', 'prize', 'walmart', 'walmart.com walmart.ca'),
    B('American Express', 'bank', 'americanexpress amex', 'americanexpress.com amex.com aexp.com', 'american express|amex'),
    B('Nationwide', 'bank', 'nationwide', 'nationwide.co.uk nationwide.com', 'nationwide (?:bank|building society|alert|fraud)'),
    B('Halifax', 'bank', 'halifaxbank', 'halifax.co.uk halifax-online.co.uk', 'halifax (?:bank|alert|fraud|online)'),
    B('Starling', 'bank', 'starlingbank', 'starlingbank.com', 'starling bank'),
    B('TSB', 'bank', 'tsb', 'tsb.co.uk'),
    B('U.S. Bank', 'bank', 'usbank', 'usbank.com', 'us bank|u\\.s\\. bank'),
    B('Zelle', 'bank', 'zelle zellepay', 'zelle.com zellepay.com'),
    B('Venmo', 'bank', 'venmo', 'venmo.com'),
    B('Cash App', 'bank', 'cashapp', 'cash.app', 'cash ?app'),
    B('Kotak', 'bank', 'kotak', 'kotak.com kotak.bank.in'),
    B('Westpac', 'bank', 'westpac', 'westpac.com.au westpac.co.nz'),
    B('ANZ', 'bank', 'anz', 'anz.com anz.com.au anz.co.nz'),
    B('RBC', 'bank', 'rbc rbcroyalbank', 'rbc.com rbcroyalbank.com'),
    B('Scotiabank', 'bank', 'scotiabank', 'scotiabank.com'),
    B('Interac', 'bank', 'interac', 'interac.ca'),
    B('MetaMask', 'bank', 'metamask', 'metamask.io'),
    B('Blue Dart', 'parcel', 'bluedart', 'bluedart.com', 'blue ?dart'),
    B('Delhivery', 'parcel', 'delhivery', 'delhivery.com'),
    B('the DMV', 'official', 'dmv', 'gov'),
    B('Canada Revenue Agency', 'official', 'canadarevenue', 'canada.ca', 'canada revenue agency|cra'),
    B('Parivahan', 'official', 'parivahan mparivahan echallan', 'parivahan.gov.in', 'm?parivahan'),
    B('TV Licensing', 'official', 'tvlicensing tvlicence tvlicense', 'tvlicensing.co.uk', 'tv licen[cs](?:e|ing)'),
    B('SunPass', 'official', 'sunpass', 'sunpass.com'),
    B('FasTrak', 'official', 'fastrak', 'bayareafastrak.org thetollroads.com', 'fastrak'),
    B('Linkt', 'official', 'linkt', 'linkt.com.au'),
    B('RingGo', 'official', 'ringgo myringgo', 'ringgo.co.uk myringgo.co.uk'),
    B('PayByPhone', 'official', 'paybyphone', 'paybyphone.com paybyphone.co.uk'),
    B('DocuSign', 'account', 'docusign', 'docusign.com docusign.net'),
    B('Dropbox', 'account', 'dropbox', 'dropbox.com'),
    B('Adobe', 'account', 'adobe', 'adobe.com'),
    B('Telegram', 'account', 'telegram', 'telegram.org t.me', 'telegram (?:support|team|security|login|account)'),
    B('TikTok', 'account', 'tiktok', 'tiktok.com'),
    B('Snapchat', 'account', 'snapchat', 'snapchat.com'),
    B('Discord', 'account', 'discord', 'discord.com discord.gg'),
    B('Steam', 'account', 'steamcommunity steampowered', 'steamcommunity.com steampowered.com', 'steam (?:support|account|community|guard)'),
    B('Roblox', 'account', 'roblox', 'roblox.com'),
    B('Disney+', 'account', 'disneyplus', 'disneyplus.com', 'disney ?(?:\\+|plus)'),
    B('Airbnb', 'account', 'airbnb', 'airbnb.*'),
    B('Vinted', 'account', 'vinted', 'vinted.* vinted.co.uk'),
    B('Flipkart', 'account', 'flipkart', 'flipkart.com'),
    B('Vodafone', 'account', 'vodafone', 'vodafone.*'),
    B('Verizon', 'account', 'verizon', 'verizon.com verizonwireless.com vzw.com'),
    B('T-Mobile', 'account', 'tmobile', 't-mobile.com t-mobile.de t-mobile.nl', 't-mobile'),
    B('Telstra', 'account', 'telstra', 'telstra.com telstra.com.au'),
    B('Airtel', 'account', 'airtel', 'airtel.in airtel.com'),
    B('Jio', 'account', 'jio', 'jio.com'),
    B('BT', 'account', 'btbroadband', 'bt.com', 'bt (?:broadband|bill|account|group)'),
    B('Tesco', 'prize', 'tesco', 'tesco.*'),
    B('Costco', 'prize', 'costco', 'costco.*')
  ];
  const HOME_SUFFIX = /^(com|co\.uk|in|co\.in|ca|com\.au|de|fr|it|es|nl|se|pl|ie|be|at|ch|co\.jp|co\.nz|com\.br|com\.mx|com\.sg|sg|ae|sa|com\.tr)$/;
  const official = (b, host) => b.domains.some(d => {
    if (d.endsWith('.*')) { const n = d.slice(0, -2), o = owner(host); return o.startsWith(n + '.') && HOME_SUFFIX.test(o.slice(n.length + 1)); }
    return host === d || host.endsWith('.' + d);
  });

  const SHORT = new Set('bit.ly tinyurl.com t.co is.gd cutt.ly ow.ly rebrand.ly rb.gy shorturl.at t.ly tiny.cc s.id buff.ly qrco.de goo.su v.gd shorter.me'.split(' '));
  const RISKY = new Set('top xyz cfd sbs icu cyou click buzz rest vip win loan monster quest bond zip mov tk ml ga cf gq lol pics hair beauty autos boats support'.split(' '));
  const CHEAP = new Set('online site live store shop website fun space life pw'.split(' ')); // cheap endings, but real shops use them too
  const BAIT = /(secure|verif|login|log-in|signin|sign-in|update|account|alert|refund|claim|redeliver|rebook|renew|billing|kyc|unlock|parcel-|-fee|payment)/;
  const PLAIN_WORD = new Set(['amazon', 'apple', 'chase', 'windows', 'outlook', 'ups', 'citi', 'norton', 'santander', 'ssa', 'irs', 'nationwide', 'discord', 'telegram', 'rbc', 'anz', 'tsb', 'dmv', 'adobe', 'linkt']);
  const NOT_LOOKALIKE = new Set(['paypay', 'amazin', 'goggle']);

  const unleet = s => s.replace(/0/g, 'o').replace(/1/g, 'l').replace(/3/g, 'e').replace(/5/g, 's').replace(/rn/g, 'm').replace(/vv/g, 'w');
  function oneApart(a, b) {
    if (a === b || Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0, d = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++d > 1) return false;
      if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
    }
    return d + (a.length - i) + (b.length - j) === 1;
  }

  function brandFlag(host) {
    const own = owner(host), label = own.split('.')[0];
    if (BRANDS.some(b => official(b, host))) return null;
    for (const b of BRANDS) for (const t of b.tokens) {
      if (t.length < 5 || label === t || NOT_LOOKALIKE.has(label)) continue;
      const parts = label.split('-');
      if (parts.some(p => p !== t && unleet(p) === t) || (t.length >= 6 && oneApart(label, t)))
        return { id: 'lookalike', brand: b, w: 5, title: `Spelled to look like ${b.name}`, why: `“${own}” is not ${b.name}. It’s a near-copy made to slip past a quick glance.` };
    }
    for (const b of BRANDS) for (const t of b.tokens) {
      const parts = host.split(/[.-]/);
      if (parts.some(p => p === t || (t.length >= 6 && (p.startsWith(t) || p.endsWith(t)))))
        return { id: 'brand-in-link', brand: b, w: PLAIN_WORD.has(t) ? 3.5 : 5, title: `Borrows the name ${b.name}`, why: `The address mentions ${b.name}, but the site belongs to “${own}”. Anyone can put a famous name in front of their own address.` };
    }
    return null;
  }

  function dissect(raw) {
    const m = /^([a-z][a-z0-9+.-]*:\/\/)?([^/?#\\]*)(.*)$/i.exec(raw.trim());
    let scheme = m[1] || '', auth = m[2], after = m[3], trick = '';
    if (auth.includes('@')) { const i = auth.lastIndexOf('@'); trick = auth.slice(0, i + 1); auth = auth.slice(i + 1); }
    const host = auth.replace(/:\d+$/, '').toLowerCase(), port = auth.slice(host.length), own = owner(host);
    const flags = [];
    const add = (id, w, title, why) => flags.push({ id, w, title, why });
    if (trick) add('at-trick', 4, 'Hides the real address behind an @', `Everything before the @ is decoration. The link really opens “${own}”.`);
    const bf = brandFlag(host); if (bf) flags.push(bf);
    if (/(^|[.-])(gov|govt|govuk|irs|hmrc|ato)([.-]|$)/.test(host) && !/(^|\.)(gov|govt|mil|nic)(\.[a-z]{2})?$/.test(host) && !bf) add('fake-gov', 5, 'Pretends to be a government site', `Real government sites end in something like .gov, .gov.uk or .gov.in. This one belongs to “${own}”.`);
    const front = host.slice(0, host.length - own.length);
    if (!bf && /[a-z0-9-]\.(com|net|org|gov|co|edu)\.(.*\.)?$/.test(front)) add('fake-front', 4, 'Puts someone else’s address in front', `It starts with “${front.replace(/\.$/, '')}” so you’ll stop reading there. The real site is “${own}”.`);
    if (isIp(host)) add('ip', 3, 'A bare number instead of a name', 'Real companies use a name for their website, not a string of numbers.');
    if (/xn--|[^\x00-\x7f]/.test(host)) add('odd-letters', 3, 'Uses letters that only look normal', 'Some letters come from another alphabet, chosen because they look the same as ordinary ones.');
    if (SHORT.has(own)) add('shortener', 2, 'The destination is hidden', `“${own}” is a link shortener. You can’t see where it goes until you’ve already gone.`);
    const tld = host.split('.').pop();
    if (RISKY.has(tld)) add('tld', 1.5, `Ends in “.${tld}”`, 'Cheap, throwaway endings like this are popular with scammers. Big companies rarely use them.');
    else if (CHEAP.has(tld) && BAIT.test(host)) add('tld', 1, `Ends in “.${tld}”`, 'Not proof of anything, but large organisations rarely use this ending.');
    if (!BRANDS.some(b => official(b, host)) && BAIT.test(own.split('.')[0])) add('bait', 1.5, 'The name is made of reassuring words', `“${own}” sounds official, but says nothing about who runs it.`);
    if ((own.match(/-/g) || []).length >= 3) add('hyphens', 1, 'A lot of hyphens', 'Long, hyphenated addresses are often thrown together for one scam and then dropped.');
    if (/\.(apk|exe|scr|msi|dmg|bat|js|vbs|iso)(\?|$)/i.test(after)) add('download', 5, 'Downloads a program', 'This link installs something on your device. Only install apps from the official app store.');
    if (/^http:/i.test(scheme) && flags.length) add('http', .5, 'The connection isn’t private', 'It starts with http, not https, so anything typed there can be read on the way.');
    return { raw, scheme, trick, before: host.slice(0, host.length - own.length), owner: own, after: port + after, host, flags, official: BRANDS.find(b => official(b, host)) || null };
  }

  const TLDS = 'com|net|org|info|biz|co|io|app|dev|gov|edu|uk|au|nz|ca|de|fr|es|nl|ru|cn|jp|br|za|ng|ke|pk|bd|ph|sg|my|id|eu|online|site|website|store|shop|live|link|page|web|tech|cloud|space|fun|club|life|world|today|email|bank|sbi|ly|gl|gd|gy|cc|tv|su|ws|' + [...RISKY].join('|');
  const WORDY = 'in|it|is|me|so|to|at|be|am|as|us|no'; // country endings that are also English words
  const LINK = new RegExp(
    '(?:https?:\\/\\/|www\\.)[^\\s<>"“”]+' +
    '|(?<![@\\w.-])(?:[a-z0-9][a-z0-9-]*\\.)+(?:' + TLDS + ')(?![\\w@.-]*@)(?![a-z0-9-])(?:\\/[^\\s<>"“”]*)?' +
    '|(?<![@\\w.-])(?:[a-z0-9]+\\.[a-z0-9-]+|(?=[a-z0-9]*[0-9-])[a-z0-9-]+)\\.(?:' + WORDY + ')(?![\\w@-])(?:\\/[^\\s<>"“”]*)?' +
    '|(?<![@\\w.-])[a-z0-9-]+\\.(?:' + WORDY + ')\\/[^\\s<>"“”]+', 'gi');

  function findLinks(text) {
    const out = [];
    for (const m of text.matchAll(LINK)) {
      const raw = m[0].replace(/[.,;:!?)\]}'"’]+$/, '');
      if (raw.replace(/^https?:\/\/|^www\./i, '').length < 3 || !/\.|localhost/.test(raw)) continue;
      out.push({ raw, start: m.index, end: m.index + raw.length });
    }
    return out;
  }

  // ---------- reading the words ----------
  const LOOKS_LIKE = { 'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'х': 'x', 'у': 'y', 'і': 'i', 'ѕ': 's', '‘': "'", '’': "'", '“': '"', '”': '"', '–': '-', '—': '-', '\u00a0': ' ' };
  function tidy(text) { // lower-case, drop invisible characters, keep a map back to the original positions
    let s = ''; const map = [];
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (/[\u00ad\u200b-\u200f\u2060-\u2064\ufeff\u202a-\u202e]/.test(c)) continue;
      const l = (LOOKS_LIKE[c] || c).toLowerCase();
      s += l.length === 1 ? l : c; map.push(i);
    }
    map.push(text.length);
    return { s, map };
  }

  const cash = '(?:[$£€₹]|rs\\.? ?|usd ?|inr ?|gbp ?)\\d[\\d,.]*';
  const R = (id, w, title, why, ...res) => ({ id, w, title, why, res: res.map(r => new RegExp(r, 'g')) });
  const RULES = [
    R('code', 5, 'Asks for a code sent to you', 'That code is the key to your account. No bank, company or delivery driver ever needs it. Anyone asking is trying to get in.',
      '\\b(?:send|give|tell|read|forward)\\b[^.!?\\n]{0,24}\\bcode\\b[^.!?\\n]{0,24}\\b(?:texted|sent|messaged|emailed) (?:to )?you', '(?:send|give|tell|forward|share|read|text|reply|provide|enter|bring)[^.!?\\n]{0,40}\\b(?:otp|one[- ]time (?:code|password|pin)|verification code|security code|passcode|(?:\\d|six|four)[- ]digit (?:code|number|pin)|code (?:we|i) (?:just )?sent)\\b',
      '\\bcode\\b[^.!?\\n]{0,40}\\bby (?:mistake|accident)\\b', 'by (?:mistake|accident)[^.!?\\n]{0,40}\\b(?:code|otp)\\b'),
    R('pin-receive', 5, 'Says a PIN or QR code will bring you money', 'Scanning a code or typing your PIN only ever sends money. You never need either to receive it.',
      '\\bscan\\b[^.!?\\n]{0,60}\\b(?:receive|cashback|refund|get paid|credit)\\b', '(?:receive|cashback|refund)[^.!?\\n]{0,60}(?:enter|type|put)[^.!?\\n]{0,20}\\bpin\\b'),
    R('digital-arrest', 5, 'Police don’t arrest people by phone or text', 'No police force holds you on a video call, warns you about a warrant by text, or takes payment to drop a case. Hang up. Nothing will happen.',
      'warrant (?:has been |was |is )?(?:issued|out)\\b|warrant for your arrest',
      'digital arrest', '(?:police|crime branch|cbi|customs|narcotics|court)\\b[^\\n]{0,60}\\b(?:skype|video call|whatsapp call)\\b', '\\b(?:aadhaar|parcel|package|passport|sim|number|account)\\b[^.!?\\n]{0,50}\\b(?:drugs|narcotics|money laundering|illegal (?:items|goods|substances))\\b', '(?:do not|don.t) (?:disconnect|hang up|end) (?:the |this )?(?:video )?(?:call|phone|line)?'),
    R('password', 5, 'Asks for your password or PIN', 'Nobody who works for a real company needs your password. Not support, not IT, not the bank.',
      '(?:reply|send|tell|give|email|text|share)\\b[^.!?\\n]{0,30}\\b(?:password|passcode|pin)\\b'),
    R('phrase', 5, 'Asks for your wallet’s secret words', 'Those words are the wallet. Whoever has them has everything in it, for good.',
      '(?:recovery|seed|secret) (?:phrase|words)|(?:12|24)[- ]words?'),
    R('safe-account', 5, 'Tells you to move your money to safety', 'There’s no such thing as a “safe account”. A bank protects your money where it is.',
      'safe account|(?:move|transfer) your (?:money|funds|savings)'),
    R('unseen', 4, 'Pay first, see it later', 'If you can’t see the place or the thing, assume it isn’t theirs. Never pay a deposit before a viewing.',
      '(?:can.t|cannot|unable to|not able to) (?:show|meet|do viewings?)', 'deposit[^.!?\\n]{0,60}(?:keys|hold it|secure it|reserve)'),
    R('not-you', 3, 'A payment you’ll want to stop', 'It’s written to make you ring in a panic. If you’re worried, call the number on the back of your card.',
      "(?:wasn't|was not|not) you[^!\\n]{0,30}\\b(?:call|ring|phone|dial|contact)\\b[^.!?\\n]{0,24}\\+?\\(?\\d[\\d ()-]{6,}\\d",
      "(?:not|n't) (?:recogni[sz]e|authori[sz]e|make)[^!?\\n]{0,40}\\b(?:call|ring|phone|dial|contact)\\b[^.!?\\n]{0,24}\\+?\\(?\\d[\\d ()-]{6,}\\d",
      "\\b(?:call|ring|phone|dial|contact)\\b[^.!?\\n]{0,24}\\d[\\d ()-]{6,}\\d[^.!?\\n]{0,12}\\bif\\b[^.!?\\n]{0,20}(?:not|n't)\\b"),
    R('did-you', 2.5, 'A “did you buy this?” alert that leads to a call', 'Real banks send these too, which is why it works. Replying is less risky than ringing. Use the number on your card, and hang up on anyone who calls you.',
      "did you (?:attempt|authori[sz]e|make|approve)[^\\n]{0,120}\\b(?:call \\+?\\d|call us|call back|will call|(?:team|agent|department)[^.\\n]{0,12} (?:call|contact))"),
    R('new-bank', 5, 'Their bank details have changed', 'This is how firms, clubs and house buyers lose thousands: a real email account is taken over and one number is swapped. Ring them on a number you already had before you pay.',
      "bank(?:ing)? (?:account |details? |information )?(?:details )?(?:(?:has|have|were|was) )?(?:been |recently |just )*(?:changed|updated)", "(?<!you've |you have |you |if you )changed (?:our )?banks?\\b", 'new (?:bank )?account[^!?\\n]{0,50}\\d{2}[- ]\\d{2}[- ]\\d{2}', '(?:our|my) new bank (?:account|details)'),
    R('sim', 5, 'Asks for the number on your SIM', 'With it, someone can move your phone number to their own SIM and collect every code sent to you.',
      'digit (?:number|code)[^.!?\\n]{0,24}\\bsim\\b', '(?:reply|send|text|share|give)[^.!?\\n]{0,40}\\b(?:sim (?:card )?number|iccid|esim (?:code|qr))\\b'),
    R('fake-app', 5, 'An app that doesn’t exist', 'There’s only one WhatsApp, and it updates through your app store. “Gold” and “Plus” versions are a way to put bad software on your phone.',
      'whatsapp (?:gold|plus|pink|blue|premium)\\b'),
    R('file', 5, 'Sends you a program to install', 'Files like this can read your texts and empty your bank account. Police, banks and power companies never send one. Delete it without opening it.',
      '\\b[\\w-]{1,60}\\.(?:apk|exe|scr|msi|xapk)\\b'),
    R('overpay', 4, 'Money that isn’t really there', 'The payment they “sent” is fake or will bounce, and what you send back is real. If money did arrive by mistake, let your bank return it.',
      '(?:accidentally|mistakenly|by mistake)[^.!?\\n]{0,20}(?:sent|transferred|paid|credited)[^.!?\\n]{0,24}(?:\\d{2,}|money|payment)', '(?:sent|transferred|paid|credited)[^.!?\\n]{0,20}(?:\\d{2,}|money|payment)[^.!?\\n]{0,30}(?:by mistake|accidentally|in error)', '(?:cheque|check|money order)[^\\n]{0,60}\\b(?:keep [$£€₹\\d]|send (?:the rest|it on|back))', 'mystery shopp\\w+', "you(?:'ve| have) overpaid"),
    R('gift-abroad', 4, 'A gift stuck at customs', 'There is no parcel. The “customs officer” who rings is part of the same team, and the charges never end.',
      '(?:sending|sent|send) you[^\\n]{0,80}\\b(?:gifts?|parcel|package|gold|laptop)\\b[^\\n]{0,120}\\bcustoms\\b', '(?:gifts?|parcel|package)[^\\n]{0,120}\\bcustoms officer\\b'),
    R('run', 5, 'Tells you to run a command', 'This opens a box where one pasted line can hand over the whole computer. No website needs it to prove you’re human.',
      '\\b(?:windows|win)(?: key| button)? ?(?:\\+|and|plus) ?(?:the )?(?:letter )?r\\b', 'paste[^.!?\\n]{0,40}(?:terminal|powershell|command prompt|run (?:box|dialog|window))'),
    R('wallet', 5, 'Wants to connect to your crypto wallet', 'Approving that request is what empties it. Wallets never need to be synced, validated or upgraded through a link.',
      'connect (?:your )?wallet', 'wallet[^.!?\\n]{0,30}\\b(?:sync\\w*|validat\\w*|verif\\w*|upgrad\\w*|migrat\\w*)\\b'),
    R('fortune', 5, 'A stranger’s fortune, shared with you', 'There is no money. Each step brings another “fee”, and it only stops when you do.',
      '\\b(?:no|without) (?:a |any |known )?next of kin\\b', 'trunk box|consignment box', '\\b(?:leave|donate|give|entrust|transfer)[^.!?\\n]{0,12} (?:my|his|her) (?:estate|fortune|wealth|inheritance)\\b(?! to (?:mum|mom|dad|me|us)\\b)', '(?:share|same|bear)[^.!?\\n]{0,10} (?:surname|last name)', "(?:keep|get|receive|have) \\d+ ?(?:%|percent)(?! off)[^.!?\\n]{0,30}"),
    R('grant', 4, 'Free money you didn’t ask for', 'Nobody texts strangers to give money away. Real schemes are listed on official sites, and you apply to them.',
      '(?:government|federal|hardship|relief|cash) grants?\\b', '(?:loan|debt)[^.!?\\n]{0,30}\\b(?:forgiveness|write-?off|cancellation)\\b', "never (?:needs? |has |have )?(?:to )?(?:be )?repa(?:y|id)\\w*", 'no credit checks?\\b', '\\bunclaimed\\b[^.!?\\n]{0,16}(?:funds?|money|pension|property|balance|refund|benefits?)'),
    R('details', 3.5, 'Asks for the details thieves use to be you', 'Your birth date, ID and account numbers together are enough to open credit in your name. No genuine company collects them by message.',
      "(?:reply|respond|register|send|provide|confirm|verify|text|enter|submit|give|share|fill)\\b[^.!?\\n]{0,60}\\b(?:date of birth|dob|national insurance|ni number|sort code|account number|aadhaar(?: number)?|pan (?:card|number)|ssn|social security number|passport (?:number|photo|copy)|card number|cvv|mother's maiden)\\b"),
    R('unprotected', 3, 'Wants payment with no way back', 'A bank transfer to a stranger has no buyer protection. Pay by card, or through the site you found it on.',
      '(?:bank transfer|zelle|cash ?app|venmo) only', '(?:pay|send|paypal|via|as|using|by|through) (?:it |as |by |via |using )?(?:paypal )?friends (?:and|&) family'),
    R('court', 3, 'A fine or court date in a message', 'Don’t pay from the message. Look the case up on the official website, or ring the court or police on a number you find yourself.',
      'notice of (?:hearing|default|violation|enforcement)', '(?:traffic|parking|toll|speeding|driving) (?:violation|offen[cs]e|challan|infraction|citation)', '\\be-?challan\\b'),
    R('vote', 2.5, 'A small favour that steals accounts', 'The voting page asks for your number and a code, and that code hands over your WhatsApp. Ring the friend: their account may already be taken.',
      '\\bvote for\\b[^\\n]{0,120}\\b(?:contest|competition|ballet|finals?|round|place)\\b', '(?:contest|competition)[^\\n]{0,80}\\bvote\\b'),
    R('opener', 2.5, 'A stranger starting a chat', 'Friendly texts from someone you can’t place are how long investment and romance scams begin. You don’t owe them a reply.',
      '^\\s*(?:hey|hi|hello)?[,! ]*is (?:this|that) (?:still )?(?!you\\b|your\\b|the\\b|a\\b|ok|on\\b|for\\b)\\w+(?:\'s (?:number|phone))?\\?', 'gave me your (?:contact|number|details)'),
    R('recruiter', 2.5, 'A recruiter you’ve never heard from', 'Task and “remote team” jobs by text are nearly always fake. Look the company up and apply on its own website.',
      "\\bi'm a recruiter\\b", '(?:experience|background|profile|resume|cv) (?:has )?caught (?:our|my)', 'role (?:matching|that matches|reviewing)', 'selected for (?:a |an |the |our )?(?:remote|online|part-time|work)', '(?:task|assistant) (?:role|needed|wanted|position)', 'job placement', 'remote (?:management|hiring|recruit\\w*|work) (?:team|department)', 'reply (?:view|info|more|interested|job)\\b'),
    R('held-mail', 2.5, 'Email you have to “release”', 'Held-back email sits in the spam or junk folder of your own email app. Look there, not on a page this message sends you to.',
      '(?:messages?|e?mails?)[^.!?\\n]{0,40}\\b(?:on hold|held|quarantine\\w*|blocked|undelivered)\\b', '\\brelease (?:them|your|the|these)\\b[^.!?\\n]{0,20}(?:messages?|e?mails?|inbox)'),
    R('loan-offer', 2.5, 'A loan you didn’t ask for', 'Real lenders don’t text strangers. The form collects everything needed to borrow in your name.',
      '(?:business|start-?up|project|personal) (?:funding|loans?)[^.!?\\n]{0,40}(?:offer|no collateral|collateral|available|approved)', '(?:credit line|line of credit|lines of credit|loan)[^.!?\\n]{0,24}\\b(?:offer|options?|ready|pending|waiting)\\b', 'no hard (?:credit )?(?:pull|check|inquiry)'),
    R('cold-job', 2, 'A job you didn’t apply for', 'Look the company up and apply on its own website. Real recruiters don’t mind.',
      'we (?:reviewed|found|saw|came across|received) your (?:resume|cv|profile)', 'reply (?:yes|1|\'yes\'|"yes") if (?:you\'re |you are )?interested', '(?:hiring|recruiting)[^.!?\\n]{0,20}(?:from home|remote\\w*|online)'),
    R('blackmail', 5, 'Threatens to expose you', 'This is a bulk-mailed bluff in most cases. Paying doesn’t end it; it marks you as someone who pays.',
      '\\b(?:recorded|filmed|video of|footage of|hacked)\\b[^.!?\\n]{0,40}\\b(?:you|your)\\b[^.!?\\n]{0,40}\\b(?:webcam|camera|naked|private|intimate|device)', '(?:send|share|post|release|leak)[^.!?\\n]{0,40}(?:video|photos|pictures|nudes|footage)[^.!?\\n]{0,40}(?:contacts|friends|family|everyone|online)'),
    R('remote', 5, 'Wants control of your screen', 'Apps like these let a stranger see and use your device as if they were sitting at it.',
      '\\b(?:any ?desk|team ?viewer|quick ?support|rust ?desk|ultra ?viewer|screen ?connect|supremo|zoho assist|zoom assist|connectwise)\\b', 'online banking (?:open|ready|logged in)', '(?:remote access|share your screen|access to your (?:computer|device|screen))'),
    R('odd-pay', 4, 'Wants payment that can’t be undone', 'Gift cards, crypto and money transfers can’t be called back. That’s why scammers ask for them and real organisations don’t.',
      '(?:pay|buy|send|purchase|using|by|with|via|in)\\b[^.!?\\n]{0,30}\\b(?:gift ?cards?|itunes cards?|steam cards?|google play cards?|bitcoin|btc|usdt|crypto(?:currency)?|western union|moneygram|wire transfer)\\b', '(?:bitcoin|btc|usdt) (?:wallet|address)', '\\bcash\\b[^!?\\n]{0,40}\\b(?:courier|collect|driver)\\b|box of gold|gold bars?'),
    R('gift-code', 5, 'Wants the codes from gift cards', 'Reading out the code is the same as handing over cash. No boss, bank or tax office is ever paid this way.',
      'gift ?cards?[^\\n]{0,80}\\b(?:codes?|scratch|photos? of)\\b', '\\bcodes?\\b[^.!?\\n]{0,30}gift ?cards?'),
    R('invest', 4, 'Promises money with no risk', 'Nobody can guarantee a return. The early “profits” you’re shown are only numbers on a screen they control.',
      'giveaway|doubling (?:all|your|every)|guaranteed (?:returns?|profits?|income)|(?:double|triple) your (?:money|investment|bitcoin|crypto)|risk[- ]free (?:profit|return|investment)|(?<!\\d)\\d+% (?:daily|weekly|per (?:day|week|month)|a (?:day|week))|guarantee[sd]? (?:me |you )?(?<!\\d)\\d+%|pre-?approved|vip (?:trading|stock|signal)', 'about to (?:explode|moon|skyrocket|take off)|\\binsiders? (?:say|tip)', '\\bcrypto (?:app|platform|trading|mining|investment)\\b|\\btrading (?:app|platform|group|signals|mentor)\\b|(?:investment|stock) (?:group|club|tips|mentor)\\b'),
    R('job', 3.5, 'Easy money for almost no work', 'Real employers don’t text strangers with high pay for simple tasks. These “jobs” end with you paying a deposit.',
      `(?:earn|make|get|salary|paid|pays|role|job|work)\\b[^.!?\\n]{0,60}${cash}[^.!?\\n]{0,14}(?:per day|a day|/ ?day|daily|per week|a week|weekly)`, `${cash} ?(?:/ ?(?:hr|hour)|an hour|per hour)[^.!?\\n]{0,40}(?:remote|from home|online)`, '\\b(?:extra|passive|side|second) income\\b', 'work(?:ing)? from home[^\\n]{0,40}(?:earn|\\bpay|income|no experience)', 'no experience (?:needed|required|necessary)', 'lik(?:e|ing) (?:youtube )?videos', '(?:daily|weekly) pay\\b|(?<!\\d)\\d(?:-\\d)? hours? (?:a|per) day', '(?:online|remote|simple|easy) (?:job|task|work)s?\\b', 'part[- ]time (?:remote |online )?(?:job|work)[^.!?\\n]{0,40}(?:whatsapp|telegram|home|remote|online)'),
    R('virus', 3.5, 'Says your device is infected', 'A web page, call or text can’t scan your device. Real virus warnings come from the security app you installed, and never include a phone number.',
      '(?:computer|device|phone|pc|system)[^.!?\\n]{0,30}\\b(?:infected|hacked|compromised|at risk)\\b', '\\b\\d+ virus(?:es)?\\b', '(?:virus|trojan|spyware) (?:detected|found|alert)', '(?:do not|don.t) (?:shut down|restart|(?:turn|switch) (?:it |(?:the|your) (?:computer|device|pc) )?off)', '(?:detected|found) (?:a |an |\\d+ )?(?:virus(?:es)?|trojan|spyware|malware)', '(?:illegal|malicious|suspicious) (?:activity|traffic)[^.!?\\n]{0,24}(?:broadband|internet|router|network|ip address|computer)'),
    R('invoice', 3.5, 'A bill for something you didn’t buy', 'The shock is the point. They want you to ring the number and “cancel”, which is where the real scam starts.',
      `(?:renew(?:ed|al)?|subscription|order|charged|invoice|auto-?debit)[^\\n]{0,70}${cash}[^\\n]{0,90}(?:call|phone|dial|contact)`, 'if you did ?n[o\']t (?:authori[sz]e|make|place)[^.!?\\n]{0,50}(?:call|dial)'),
    R('prize', 3, 'You’ve won something you never entered', 'If you didn’t enter, you didn’t win. Next comes a “fee” or a form that collects your details.',
      "you(?:'ve| have)?(?: been)? (?:won(?!')|selected to (?:win|receive)|chosen to (?:win|receive))", 'claim your (?:free )?(?:prize|reward|gift|winnings|voucher)', `claim your ${cash}`, 'selected as (?:a |an |the |our )[^.!?\\n]{0,40}winner', 'reply (?:claim|win)\\b', 'kaun banega crorepati|\\bkbc\\b|\\bdear winner\\b', '\\blottery\\b[^.!?\\n]{0,40}\\b(?:winner|claim|prize|department|board|agent|commission|fund)\\b|(?:international|national|state) lottery|\\blucky (?:winner|draw)\\b', '(?:number|email|name)[^.!?\\n]{0,14}(?:was|been|is) (?:randomly )?(?:selected|chosen|drawn)'),
    R('new-number', 3, 'A loved one with a new number', 'Ring them on the number you already have. If it’s really them, they’ll answer or call you back.',
      '(?:this is|here is|save) my (?:new|temp(?:orary)?) (?:number|phone)|my new number', '\\bnew phone\\b(?! who)|\\bchanged my number\\b', 'my phone (?:went|fell|got|is) (?:in|into|down|under|run)', '(?:dropped|lost|broke|smashed|cracked)[^.!?\\n]{0,12} (?:my )?phone', 'phone (?:is |has |got )?(?:broke|broken|smashed|lost|stolen|died|damaged)', 'us(?:e|ing) (?:a )?(?:friend\'?s|someone else\'?s)', 'text(?:ing)? (?:you )?from (?:a|my) (?:friend\'s|new|different) (?:phone|number)'),
    R('trouble', 3, 'A sudden emergency that needs money', 'Panic is the tool. Voices and photos can be faked now too. Hang up and ring the person, or someone who’s with them.',
      '\\b(?:in|into|been in|had) (?:an? )?(?:car |bad |road )?(?:accident|jail|hospital|custody|prison)\\b', '(?:son|daughter|grandson|granddaughter|husband|wife|mother|father)[^.!?\\n]{0,20}(?:arrested|kidnapped|accident)', '\\bbail\\b|\\bbond money\\b|\\bstranded\\b|\\bstuck abroad\\b', 'emergency (?:surgery|operation|treatment)|hospital bills?\\b', '\\bin (?:a|an) (?:car |bad |terrible )*(?:crash|wreck)\\b', '\\bat the (?:police )?station\\b'),
    R('hush', 2.5, 'Tells you not to tell the family', 'They’re the people who would know it isn’t true. Ring one of them now.',
      "(?:do not|don't|dont)[^.!?\\n]{0,12} (?:tell|worry|call|ring)[^.!?\\n]{0,12}\\b(?:mom|mum|mam|dad|grandpa|grandad|grandma|nan|parents|wife|husband)\\b"),
    R('excuse', 2.5, 'A reason they can’t use their own money', 'A frozen card or a locked banking app explains why it has to be you, and why it can’t wait.',
      "\\bmy (?:bank )?(?:card|account|bank|banking app)(?:'s| is| has| was| got)?(?: been| just)* (?:frozen|blocked|locked|declined|not working|on hold|restricted)\\b"),
    R('stranger', 2, 'A “wrong number” that keeps chatting', 'Friendly wrong-number texts are how long investment and romance scams begin.',
      'wrong (?:number|person)'),
    R('discreet', 2.5, 'A quiet favour for the boss', 'Pretending to be a manager is a well-known way to get staff to buy gift cards or pay a fake invoice. Ring them on the number you already have.',
      '\\bdiscree(?:t|tly)\\b', '\\b(?:handled?|taken care of|sorted) (?:quietly|privately|confidentially)\\b'),
    R('kyc', 3, 'Says your ID papers are out of date', 'Phone companies and banks don’t cut you off by text over paperwork. Check in their app, or in a branch.',
      '\\b(?:sim|kyc|pan|aadhaar)\\b[^.!?\\n]{0,30}\\b(?:pending|incomplete|expired|not (?:verified|updated|linked))\\b'),
    R('secret', 3, 'Tells you to keep it quiet', 'Secrecy keeps you away from the people who would spot this straight away. Tell someone.',
      "(?:do not|don't|dont) (?:tell|inform|mention)[^.!?\\n]{0,20}(?:anyone|anybody|bank|family|police|staff|this)", 'keep (?:this|it) (?:a )?(?:secret|between us|confidential|private)'),
    R('credentials', 2.5, 'Asks for your private details', 'Real companies don’t ask you to “confirm” details through a message. Open their app or type their address yourself.',
      '(?:confirm|verify|update|validate|enter(?:ing)?|provide|submit|send)[^.!?\\n]{0,30}\\b(?:identity|password|pin|card (?:details|number)|bank details|payment (?:details|method|info\\w*)|billing (?:details|info\\w*)|account(?: details)?|kyc|pan|aadhaar|social security|personal (?:details|info\\w*)|(?:delivery|shipping|postal) address)\\b',
      "\\b(?:confirm|verify|update|validate|provide|submit|upload(?:ing)?)(?: your| the)?(?: [a-z]+){0,2} (?:info|information|insurance|age|id|status|bank info|tax info|revenue)\\b"),
    R('threat', 2.5, 'Threatens a penalty', 'Fear makes people skip checking. A real problem will still be there after you’ve looked it up yourself.',
      '(?:account|card|aadhaar|pan|computer|device|service|membership|access|sim|number|parcel|package|licen[cs]e|subscription|apple id)[^.!?\\n]{0,35}\\b(?:suspended|locked|blocked|closed|deactivated|terminated|disabled|deleted|restricted|limited|cancell?ed|returned|disconnected|on hold|being held)\\b', '(?:card|account|cover|policy)[^.!?\\n]{0,12}\\bexpir(?:ing|ed|es)\\b', '\\b(?:warrant|arrest(?:ed)?|legal action|prosecut\\w+|court action|digital arrest|deport\\w*)\\b', '(?:electricity|power|gas|water|internet|phone line)[^.!?\\n]{0,40}(?:disconnected|cut off|terminated)', '\\bviolat(?:ed|ion|es)\\b|copyright infringement', '(?:photos|files|emails|data|page|profile)[^.!?\\n]{0,30}(?:be )?(?:deleted|disabled|removed|erased)', '(?:avoid|incur|result in|face)[^.!?\\n]{0,40}\\b(?:penalt\\w+|fines?|suspension|disconnection|termination|prosecution)\\b', '(?:restore|regain|keep|maintain|or lose)[^.!?\\n]{0,24}\\b(?:access|coverage|benefits|service)\\b', 'unusual (?:activity|sign-?in|login)|suspicious (?:activity|login|transaction)'),
    R('late-fee', .5, 'Mentions a late fee', 'Normal on a real bill. Scammers copy it, so check the bill on the company’s own site.', 'late fees?\\b'),
    R('fee', 2, 'A small payment to fix a problem', 'The small amount isn’t the goal. Your card number is.',
      '(?:customs|delivery|redelivery|release|handling|processing|shipping|toll|unpaid)[^.!?\\n]{0,12} (?:fee|charge|duty|balance|toll)', `(?:pay|fee|charge)[^.!?\\n]{0,20}${cash}`, '(?:outstanding|unpaid|overdue)[^.!?\\n]{0,20}(?:toll|balance|fine|fee|bill)', 'pay (?:the |a |for )?(?:postage|shipping|delivery|deposit|release)', 'unable to deliver|(?:incomplete|incorrect|missing) (?:address|house number)'),
    R('refund', 2, 'Money you weren’t expecting', 'Surprise refunds are bait. Check by signing in yourself, not through the message.',
      '(?:tax|due an?|claim your|pending|eligible for an?) ?(?:tax )?(?:refund|rebate|compensation)|refund of|(?:approved|released?) (?:your |for )?[^.!?\\n]{0,14}(?:compensation|funds?|inheritance|payment)', '\\bbeneficiary\\b|\\binheritance\\b|million (?:usd|dollars|pounds)|(?<!\\d)\\d+% off'),
    R('money-ask', 2, 'Asks you to send money', 'Before money leaves your account, speak to the person on a number you already had.',
      `(?:send|transfer|lend|deposit|cover|wire|spot)(?: me| us)? (?:${cash}|\\d{2,})`, `\\\\bneed ${cash}`, '(?:need|do me|ask you) a (?:big |quick |small |huge )?favou?r', '(?:need|send)[^.!?\\n]{0,12}money', '(?:need|help)[^.!?\\n]{0,20}(?:pay(?:ing)? (?:a |my |this )?(?:bill|rent|invoice)|money)', '(?:pay|give) (?:you|it) back|send it back|refund you\\b', '(?:help|need)[^.!?\\n]{0,24}\\b(?:bill|ticket|visa|surgery|fees?)\\b', 'pay someone'),
    R('call', 2, 'Pushes you to ring their number', 'The number in the message rings the scammer. Use one from your card, a bill or the official website.',
      '(?:call|dial|phone|ring|contact|text)\\b[^.!?\\n]{0,45}(?:\\+?\\d[\\d ()-]{7,}\\d)', '\\bpress \\d\\b', 'call (?:this|the) number(?! on)'),
    R('hurry', 2, 'Rushes you', 'A deadline stops you thinking and checking. You nearly always have more time than they say.',
      '(?:with)?in (?:the next )?\\d+ ?(?:hours?|hrs?|minutes?|mins?)\\b', '(?<!nothing |not |isn\'t |non-)\\burgent(?:ly)?\\b', '\\bimmediately\\b|\\bact (?:now|fast)\\b|\\bright away\\b|\\basap\\b', '(?:final|last) (?:notice|warning|reminder|chance)', '\\b(?:be|get) [a-z]+ (?:today|tonight)\\b', '(?:expires?|blocked|suspended|closed) (?:today|tonight|soon)', 'only \\d+ (?:places?|spots?|seats?|left)', '(?:claim|verify|update|pay|click|confirm)[^.!?\\n]{0,24} now\\b', 'before (?:it (?:disappears|expires|is deleted)|the (?:deadline|window closes))'),
    R('move', 1.5, 'Moves you to another app', 'Private chat apps have fewer checks, and no company records of what was said.',
      '(?:message|msg|add|contact|text|chat|reach|join|dm)[^.!?\\n]{0,18}(?:whatsapp|telegram|signal)'),
    R('sweet', 1.5, 'Gets close, fast', 'Affection from someone you’ve never met, followed by a request, is a pattern, not a romance.',
      '\\bmy dear(?:est)?\\b|\\bmy love\\b|\\bsoul ?mate\\b|when we (?:finally )?meet|stuck (?:at|in) the airport|(?:fly|come|flight) to (?:see|meet|visit) you'),
    R('nobody', 1, 'Doesn’t know your name', 'A company you have an account with knows what you’re called.',
      '\\bdear (?:valued |esteemed )?(?:customer|user|client|member|sir|account holder|beneficiary|friend)\\b'),
    R('click', .5, 'Tells you to tap a link', 'Go to the website or app yourself instead.', '(?:click|tap|press)[^.!?\\n]{0,14}(?:here|link|below)')
  ];

  // "We will never ask for your PIN" is advice, not a request: blank it out for the rules that ask for secrets
  const PROTECTIVE = /\b(?:never|do not|don't|dont|will not|won't)\b(?:(?!\b(?:except|unless|but|only)\b)[^.!?\n]){0,60}\b(?:share|ask|give|disclose|tell|reveal|send)\b(?:(?!\b(?:except|unless|but|only)\b)[^.!?\n]){0,80}/g;
  const GUARDED = new Set(['code', 'credentials', 'remote', 'odd-pay', 'details', 'sim']);

  // Most scams share one shape whatever the wording: a hook (fear, gain, curiosity), then a way for them to get at you.
  const HOOKS = [
    ['fear', /\b(?:failed|unpaid|outstanding|overdue|suspen\w+|locked|blocked|paused|expir(?:ed|es|ing)|unusual|suspicious|unauthori[sz]ed|unresolved|(?:payment|purchase|log-?in|sign-?in|transfer) (?:was |has been )?attempted|attempted to deliver|new device|new (?:sign|log)-?in|not you|wasn't you|error|penalt(?:y|ies)|violat\w+|offen[cs]e|disconnect\w*|terminat\w+|restricted|unpublished|deactivat\w+|reported your|goes against|avoid (?:losing|interruption)|lose (?:your|access)|on hold|illegal|fraud\w*|refused|problem (?:with|processing)|(?:couldn't|could not|unable to) (?:take|process|verify|deliver|complete)|(?:couldn't|could not|can't|cannot) be (?:delivered|processed|completed|verified)|held (?:for|at|by|in)|incomplete address|discrepanc(?:y|ies)|or lose|(?:didn't|did not) go through|failure to|infected|hacked|compromised|declined|not recogni[sz]e|(?:didn't|did not) request|(?:on hold|held) in|quarantine\w*|auto-?renew\w*|cancel now|will stop working|will be (?:deleted|disabled|closed))\b/],
    ['gain', /\b(?:congratulations|you(?:'ve| have)? won|winner|rewards?|prizes?|cashback|(?:tax|council|energy) rebate|refund|compensation|unclaimed|approved for|sanctioned|(?:been|was|were) (?:selected|chosen)|bonus|inheritance|gift cards?|(?<!are you |i'm |you're |be |am |feel |i am |sugar |gluten )free (?!to\b|on\b|at\b|for\b|tonight|this|after|now|tomorrow|today|if\b|and\b)\w+)\b/],
    ['lure', /\b(?:voicemail|(?:tasks?|documents?|messages?|files?)[^.!?\n]{0,20} (?:awaiting|await|pending|waiting)|(?:awaiting|needs|requires) your signature|review (?:the )?document|vote for|sent you an? (?:photo|picture|video|message|file)|is this you|you(?:'re| are) in this|see who|who viewed|shared an? (?:file|document|photo|video|folder) with you|before it disappears)\b/],
    ['task', /\b(?:verify|validate|update|claim|respond|restore|reactivate|unlock|re-?enter|schedule|confirm)(?! (?:your |the )?(?:appointment|attendance|booking|place|visit|shared|calendar|diary|notes?|doc\w*|spreadsheet|app)\b)\b/]
  ];
  const PATTERN = {
    fear: [3.5, 'Worries you, then hands you a link', 'A real problem will show up when you open the company’s own app or type its address yourself.'],
    gain: [2.5, 'Promises something, then hands you a link', 'The good news is there to get you to the page, where they ask for your card or your details.'],
    lure: [2.5, 'Makes you curious, then hands you a link', 'If a friend or colleague really sent it, ask them first, somewhere other than this message.'],
    task: [2.5, 'Gives you a chore, then a link to do it', 'If it really needs doing, it will be waiting when you sign in the way you normally do.']
  };
  // who is this supposed to be from? A name before a colon, or "from Willow Clinic", counts
  const GENERIC = /^(?:urgent|important|action|alert|notice|reminder|final|last|security|fraud|warning|attention|account|payment|delivery|toll|your|dear|hi|hey|hello|update|verify|confirm|congrat\w*)\b/i;
  const signed = t => { const p = /^\s*([\p{L}\d][\p{L}\d .&'’+-]{1,34}):/u.exec(t); return !!(p && !GENERIC.test(p[1])) || /\b(?:from|at|with|by|for|thanks,?|regards,?|love,?|it['’]s|this is|I['’]m)\s+(?:the\s+)?\p{Lu}\p{L}/u.test(t); };
  const YOURS = /\b(?:your (?:\w+ ){0,2}(?:account|package|parcel|appointment|prescription|refund|payment|delivery|benefits|insurance|card|order|paycheck|toll|tax|coverage|security|subscription|booking|vehicle|licen[cs]e|identity|status|info|address|return)|package held|an unpaid)\b/;
  const OWN_APP = /\b(?:in|open|through|using|via) (?:the|our|your) (?:[\w-]+ ){0,2}app\b|number on the back of your card|\bopen settings\b/;
  const FEE = /\b(?:pay|deposit|transfer|send|cover)\b[^.!?\n]{0,30}\b(?:processing|file|insurance|clearance|activation|registration|handling|release|admin\w*|legal|courier|verification)\b(?:[^.!?\n]{0,12}\b(?:fees?|charges?|costs?)\b)?/;
  const REWARD = /\b(?:loan|approved for|sanctioned|release (?:the |your )?funds|winnings|prize|grant|inheritance|refund you|bought your|buy your|buying your|interested in (?:the|your)|sending a courier)\b/;
  const GOV = /(?:^|\.)(?:gov|mil)$|(?:^|\.)(?:gov|govt|nic|nhs|police|mil)\.[a-z]{2}$|(?:^|\.)(?:canada|gc)\.ca$/;
  const squash = t => t.replace(/[^a-z0-9]/g, '');

  // Whatever the story, these are the things a message can ask of you. Finding one isn't a warning; it's the bit to check.
  const WANTS = [
    ['money', 'your money', /\b(?:pay|payable|repay|transfer|deposit|donate|settle|lend|invest|cheque|iban|refundable|cash|usdt|bitcoin|buy now|gift ?cards?|new payee|sort code|(?:return|refund|send back) the)\b|\b(?:send|need|give|wire|return|cover)\b[^.!?\n]{0,30}(?:money|\d[\d,]{2,}|[$£€₹] ?\d)|[$£€₹]\d[\d,.]*k?\b[^.!?\n]{0,24}\b(?:today|now|deposit|upfront|each)\b/],
    ['money', 'your money', /^(?!.*\b(?:refund of|refund for|payment of|you sent|you(?:'ve)? paid|received|processed|went through|debited|withdrawn|direct debit|renews|did you (?:attempt|authori[sz]e|make)|have you attempted)\b)[^]*(?:[$£€₹] ?\d|\b\d[\d,]{0,15} ?(?:rupees|rs|euros|dollars|pounds|usd|inr)\b)/],
    ['install', 'you to install something', /\b(?:install|download)\b(?! (?:our|the) (?:[\w-]+ )?app\b)/],
    ['code', 'a code or password', /\b(?:send|bring|tell|give|share|read|text|forward|reply|enter|provide|need)\b[^.!?\n]{0,40}\b(?:otp|codes?|pins?|passwords?|passcodes?|thumb ?(?:impression|print))\b/],
    ['details', 'personal details', /\b(?:your birthdays?|date of birth|which bank|full name|id number|passport (?:number|photo|copy)|aadhaar|account number|online banking|personal details|thumb ?(?:impression|print)|national insurance|who lives|(?:photo|picture|copy) of your|house (?:is |will be )?empty|spare key|front and back|home alone)\b/],
    ['call', 'a call or a reply', /\b(?:call|ring|phone|dial|contact|text|message)\b[^.!?\n]{0,45}\d[\d ()-]{6,}\d|\b(?:will|shall|going to) (?:call|ring|phone)\b|\b(?:use|have|download) (?:whatsapp|telegram|signal)\b|\b(?:message|text|add|contact|chat|talk|reach|find|speak|join|reply|here|me|us|move|over)\b[^.!?\n]{0,40}\bon (?:whatsapp|telegram|signal)\b|\btalk privately\b|\bstay on the (?:line|phone|call)\b/],
    ['quiet', 'your silence', /\b(?:do not|don't|dont) (?:tell|mention|inform|speak|talk)\b|\bkeep (?:this|it) (?:a )?(?:secret|private|quiet|between us)\b/]
  ];

  const TYPES = [ // first match wins
    ['blackmail', (t, i) => i.has('blackmail')],
    ['family', (t, i) => i.has('new-number') || i.has('trouble') || i.has('hush') || /\b(?:hi|hey|hello) (?:mum|mom|dad|grandma|gran|nan)\b/.test(t) && i.size],
    ['tech', (t, i) => i.has('remote') || i.has('virus') || i.has('run')],
    ['money', (t, i) => i.has('job') || i.has('recruiter') || i.has('cold-job') || i.has('loan-offer') || i.has('invest') || i.has('stranger') || i.has('opener') || i.has('wallet') || i.has('advance') || i.has('unprotected')],
    ['prize', (t, i) => i.has('prize') || i.has('grant') || i.has('fortune')],
    ['romance', (t, i) => i.has('sweet')],
    ['official', (t, i) => i.has('digital-arrest') || i.has('fake-gov') || i.has('court') || /\b(?:tax|warrant|arrest|court|police|passport|visa office|government|benefit|toll|fine|customs officer|cbi)\b/.test(t)],
    ['parcel', t => /\b(?:parcel|package|deliver\w*|courier|shipment)\b/.test(t)],
    ['bank', t => /\b(?:bank|banking|kyc|debit card|credit card|upi)\b/.test(t)],
    ['account', t => /\b(?:account|subscription|membership|password|sign-?in|login)\b/.test(t)]
  ];

  // small everyday words that give away a language the rules can't read. Words that are also English are left out.
  const OTHER = new Set(('aapka aapke aapki aapko aapne apna apne apka mera meri hum tum kya kyu kyun nahi nahin mat hai hain hoga jayega jaega jayegi karo karein karen kariye kijiye kisi liye liya kiya diya batana bhai khana khata paisa paise turant abhi jaldi raat aaj ' +
    'su sus una está cuenta usted ustedes por para favor nuestro nuestra pero ahora ha sido número dinero ' + 'votre vous est sont une avec pour dans compte été bloqué veuillez nous cliquez merci ' +
    'ihr ihre ihrem ihren ihnen wurde wird werden bitte und nicht sofort konto ist ein eine einen der das mit für auf paket ' + 'sua seu você conta foi não uma clique agora ' + 'il tuo tua suo è stato della conto gli clicca ' +
    'uw een het van niet rekening geblokkeerd klik wordt ' + 'anda akaun telah sila sekarang untuk dan yang dengan ini tidak akan bank-anda ' + 'hesabınız lütfen için bir ve kargo ' + 'twoje twoja konto zostało proszę jest nie się kliknij ' + 'bhejo bhej varna warna bharo mujhe chahiye jaldi ' + 'ditt och är att på har inte ' + 'iyong ang mga ng ay po hindi').split(' '));
  // Everyday English, so a message in a language nobody listed is still noticed: too few of these and we say we can't read it.
  const EVERYDAY = new Set("ab able about above accept accepted access accident accidentally according accounts ache aches across act action activity add added adding additional address adorable adult adults adviser aeroplane afraid after again against age agenda agent agents ago agree aim air album alert alex allow almonds almost alone along already also always amazing amazon among amount and android angry ankle anna anniversary annual another answer anxious any anyone anything anyway apart appeal appear apple application applications apply applying appointment appraisal approved april are area aren't army around arrange arrest arrested arrival arrive arrived arriving arsenal art asap ask asked asking asks asleep assets assistant ate attached attempt attempted attempts attention attic august aunt auntie aunty authentication authenticator authorize auto automatic automatically autumn available avocado avoid awaiting awake away awesome awful awning aye ba babe baby back backing backpack backup bacon bad badminton bag bail bake baked baking bal balance ball ballet balloon balloons banana bananas bandage banker banking banks bar barbecue barber barbie barking baseball basement basil basketball bath bathroom batteries battery bbq be beach bean beautiful because bed bedroom bee beef been beer beers before behind being believe bella belly belongs below belt benefits beside best better between beware big bike billing bingo bins biology birth birthday birthdays biscuit biscuits bit black blackmail blackmailer blanket blazer bleach bless blocked bloke blood blouse blue blueberry board boarding boards boat body boiled boiler bond bonfire bonnet book booked booking books boots boring born borrowed boss both bottle bought bouquet bowl bowler bowling box boy bracelet brake brakes branch brave brb bread break breakfast breakthrough breakup breeder bride bridesmaid brilliant bring bringing british bro broccoli broke broken broom brother brought brown browser bruise brunch btw buddy budget budgets budgie build builder builders built bulb bulbs bump bumper burger burgers burglar burn burned burnt burrito business busy but butter butterfly buttons buy buying buzzing by cab cabbage cabin cable cake calendar called caller calm camera camp camping campsite campus can can't canada cancel cancelled candle candles candy canoe cap car caravan card cards care caretaker carols carpet carriage carrot carrots carry carrying cart case cash cat cataract catch caught cauliflower cecilia celebrity cellar census cereal ceremony certificate chain chair chairs chance change changed changes channel charge charged charger charges charging charity chase chat cheap check checking checks checkup cheeky cheerio cheers cheese chef chemistry cheque chess chicken chickpeas child children chilli chips chocolate choir choose choosing chopped chris christmas chuffed church cider cinema circle city civic claim class clean cleaner cleaners cleaning clear clearance clearing clever clicking clients cliff climb climbing clip clock close closed closes clothes clothing cloud club clumsy coach coat cocktail coconut codes coffee coins cold colleague collect collected collections college collins colour comes comfy coming command comments community companies company compost computer concert confirm confirmed congrats congratulations connect connection consultation consumer contact contacted contacts containing contains contest continue control cook cookie cookies cooking cool copied copy copyright corner cost costs costume cot cottage cough could couldn't council count country couple courier course court cousin cousins cover coverage cow coworker coz crackers cranky crash crate crayons crazy cream credit crib cricket crime crisps crochet cross crowd cruise cry cucumber cumin cup curly currently curry curtains cushion customer customers customs cut cute cutting cuz cycle dad daffodils daft daily dana dance dark darling data date dates dating daughter david dawn day days dead deadline deal dear debit debited debt december decide deck declined decorator deep delay delayed delays delete delhi delicious deliver delivered delivery demo dental dentist department departs deployed deposit desk despite dessert details detected detergent device devices diaper diapers dice did didn't diesel difference different difficult digit digital digits dinner dinners direct dirty dis disappears disaster disconnected discreetly discrepancies disgusting dish dishwasher disk divorce diwali doctor doctors document documents does doesn't dog don't done door doorbell doors dorm down downstairs draft drain drains drank draw drawer drawers drawing dreadful dream dreaming dress drill drink drinks drive driver drives driving drop dropped dropping drugs drums dry dryer duck dude due dull dunno during dusk duty duvet each ear earlier early earn earrings earth east easter easy eat eaten effect egg eid eight either elbow electrician electricity eleven eli eligible elm else embarrassed emergency emma employee employment empty end ended ending ends energy engaged engagement engineer engineers enjoy enough ensure enter envelope episode error especially essay estate even evening ever every everyone everything everywhere evidence exam exams exchange excited exciting exclusive exhaust exhausted expansion expect expecting experience expert expired expires explain explanation explode extend external extra eye eyes fab face facility fact factor failed failure fair fake faked fall family fancy fantastic far farm father fault favor favour favourite february fee feeding feel feelings fees feet fella felt fence ferry fever few fi fiance fiancee fifty file files fill finalize finally finance find finds fine fingerprint finish finished fire fireworks first fish fishing fit fitted five fix fixed fixing flat flatmate flexible flight flights flip floor flops flower flowers flu fly foggy folders folding folks follow following food foot football footy for forest forget forgetful forgiveness forgot fork form forms fortnight forwarding found four fox frame fraud free freeze freezer freezing fresh friday fridge fried friend friendly friends fringe from front frosty frozen fruit full fun funding funds funny further fyi gallery game garage garden gardener garlic gas gate gave gazebo geek general generate generic gentle genuine geography gerbil get gets getting gifts gig gin ginger girl give giveaway glad glass glasses gloves glue go goal goals god goes going gold goldfish golf gone gonna good goodbye goodnight gorgeous got gotta government gown grab grabbed grabbing grades graduation gran grandad granddaughter grandkids grandma grandpa grandparents grandson granny grant grapes grass grateful gravy great green greenhouse greetings grey grilled groom gross ground group grow grumpy guardian guess guest guests guitar gutted gutter gutters guy guys gym hadn't haha hahaha hair haircut half halftime hall halloween hallway ham hammer hamper hamster handed handing handled hands hanukkah happen happy harbour hard hart hasn't hate have haven't having head headache heading headphones headset health hear heard hearing heart heat heatwave heavy hedge hedgehog helen hello helmet help helps here hey high highlights highway hike hiking hilarious hill him hinges hiring his history hit hockey hold holding holes holi holiday holidays home homework honda honey honeymoon hoodie hoover hope horrible horse hospital host hosting hot hotels hour hourly hours house household how however hub huge hulu hummus hun hundred hungry hurry hurt husband i'd i'll i'm i've iban ice icy id idea identity idk if ignore ill illegal images immediate immediately immigration imo important impression including income incomplete incredible indeed infected ins insane inside insiders insists install installed instead insulation insurance interested intern interruption interview interviewer into investment investor invitation invitations invite invited invoice invoices ironing isn't issue issued it it'll it's itch itchy items its itself jab jacket jam jan january jealous jeans jennifer jo job joe jogging join joke journey juice july jumper junction june jury just karaoke karen kayak keep keeping ketchup kettle key keyboard keys kick kickoff kid kids kim kin kinda kindly king kitchen kitten knackered knee knew knife knitting knock know known knows lab ladder lads ladybird lake lamb lamp landed landlord laptop large lasagne lass last late later latest laugh launch laundry lawn lawyer lazy lead league leak leaked leaking learn leash least leave leaves leaving lecture lee leeds left leftovers leg legal leggings leisure lemme lemon lemonade lend lentil lentils less let lets letter lettuce library licensing life lift lightning like likely lily limited lin linda line lines linked lipstick lisa list listen listing litter little live lives lloyds lmao loan local location lock locked locker lodger loft log logged login lol lolly long loo look looked looking looks loose lorry lose losing lost lot loud louisiana lounge love loved lovely low loyal ls luck lucky luggage lunch mac machine mad made maintain maintenance make makes makeup making manage management manager mango many maple mar marathon march mark market marks married mask match matched matches matching mate mates maths matter matters mattress may maya maybe mayo meal meals mean meat mechanic medal media medication medicine meet meeting meetings meh mehndi mel melt melting members membership mental mentor meow mess messages met meta meter method miami michelle microwave midday middle midnight might mile mileage milk mind minds mine minimum minister mins minutes mismatch miss missed missing mistletoe misty mittens mixed mom monday money month monthly months moody moon mop morales more morning mosquito most mot mother motorbike motors motorway mountain mouse mouth move moved mover movie moving mower mr mrs much mud muffin mum mums municipal museum mushroom mushrooms music must mustard my myself mystery nah nails nair name names nan nap nappies nappy naps national nationally naughty navratri near nearly neck necklace need needed needs neighbor neighbors neighbour neighbours nephew nephews nervous netball network never new newborn news next ni nice niece nieces night nightly nightmare nina nine ninetieth nobody noisy non noodles noon nope normally north northern nose not notes nothing notice noticed november now nowhere nuisance numbers nurse nursery nuts oak oasis october octopus odd of off offer offers office officer officers official officials often oil old older olive omar omg omw once one ones onion only onto oops open opened opening opens opt optician options orange order orders other otherwise ouch our out outside outstanding oven over overdue overtime owe own pack package page pages pain paint painted painting pair pal pancake pancakes panels panic pants paper parcel parent parents park parked parrot parsley part party pass passed passing passkey passkeys passport passwords past pastor pat patel path patio paused paws pay payable payee paying payment payments peace peach pear peas pen penalties penalty pencil pending pension people pepper perfect perfume perhaps person personal petition petrol pharmacy phew photos physics physio piano pick picked picks pickup picnic picture pictures pie piece pier pilates pillow pills pin pineapple pink pins pint pitch place placed plan plane plant plaster plate platform play playground playlist plug plumber plumbing plus pocket point police policy polite pool poor pop popcorn porch pork porridge portal position possible post postage posted postman potato pottery pound power practice pram pratap prawns prayer preferences pregnant prescription present press pretending pretty prevent price prime print printer prius privacy private privately privileges prize prizes probably problem proceed process processed processing product professional professor profile profits promise promotion promotional promptness proof properly protect protection proud prove proves pub publishers pudding pull pumpkin puncture puppy purchase purring push pushchair put puzzle quarter queen question questions queue queueing queuing quick quickly quiet quite quiz quote quotes quoting rabbit rabies radiator raffle rain raining rainy raj ramadan ran rana random rang rash raspberry rate rather rating razor re reach reactivate read reading ready real really reason reasons rebate recall receipt receipts receive received receives recent reception recharge recipe recital reconnect record records recovery recruiter recruiters recycling red redelivery reed reeves referee reference refill refund refunded refused regarding register rehearsal relative release released relieved remains remember reminder remote remove removes renew renewed renews rent renting repair repay repaying replacement reply replying report reported reports request requested require required rerouted reschedule rescheduled reserve reserved reset resets resolve respond rest restart restaurant restore result results resume resurfacing return returned reused revenue reverse review reviewed reviewing revision reward rhea ribbon rice rich ride ridiculous right ring risk river road roast roasted robert role romance roof roofer room roommate rose roses rota round roundabout router routine row rowing royal rs rsvp rubbish rug rugby rule rules run running rupees rush russia sad safe safely safety said sailing salad salmon salt sam same sanctioned sandals sandcastle sandpit sandwich sarah sat satchel saturday sauce sausage save saved saves saving savings saw say saying says scale scam scams scan scanning scarf schedule scheduled scheme school science scissors scooter score scored scrapbook scratch screen screws script sea search seaside season seat seated seats sec second secrecy secret section secure securely security see seed seeds seem seen select selected sell selling seminar send sender sending sends seniors sent separate september series services session set sets settings settle settled seven several sewing shah shall shampoo share shared shares shattered she shed sheep sheets shelf sherry shift shifts shipment shipped shipping shirt shoe shoes shop shoppers short shortly shots should shoulder shouldn't shout show shower showers shows shrimp shut sick side sign signal signature signed signing silly silver sim simple since sing singh single sink sir sis sister sit site sites six size skating skiing skin skirt slated sledging sleep sleepy slept slide slides slippers slippery slow slower small smell smelled smile smoothie snack sneakers sneeze sniffles snoring snow soap soccer social sock socket socks sofa software solar some someone something sometimes somewhere song soon sooner soonish sophia sore sorry sort sorta sorted sound sounded sounds soup south sow soz spare sparklers speak speaker special speech spelling spend spicy spider spinach sponge spoon sport sprained spreading spreadsheet spring sprint squad squash squat squirrel staff stage stairs stand standards stands standup star start started starting starts starving state statement station status stay steak step sticker stickers still stirred stocking stockings stoked stolen stomach stop stops storage store storm stormy story straight stranger strawberries strawberry street stressed stretch stroller strong stuck student study stuff stuffed stunning submit subscription successfully such sudden suddenly sugar suit suitcase summer sunburn suncream sunday sunglasses sunny sunscreen supper supply sure surfing surgeon surgery surname surprise sushi suspended suspension suspicious sweater sweet sweetheart sweets swim swimming swimsuit swings switch swollen synced syndicate system tab table tablet tablets taco tacos tail take takeaway taken takeout takes talk tall tap tapping taps targeted tarmac task taste tasted tasty tax tbh tea teach teacher team teams tech technician teen teenager teeth teething telegram tell tells telly temporarily temporary tenant tennis tent term terminal terms terrible test testing texas text texted texting texts th than thank thanks thanksgiving that that's the theater theatre theft their them then there these they they'd they'll they're they've thieves thing things think thinking thinks third thirsty this those though thought thousands threat threaten threatening three thrilled throat through throw throws thumb thunder thursday ticket tickets tidy tie tiles till time times tire tired tires title toast today toddler toe toenail tofu together toilet told toll tom tomato tomatoes tomorrow tonight too took tooth toothbrush toothpaste top tortoise totally touch touched towel towels town toy track trades traffic trail trailer train trainer trainers training transaction transfer trash travel tray treats tree tricky tried trip trophy trouble trousers truck true trunk trust trusted trustworthy try trying tube tue tuesday tulips tummy tuna turkey turmeric turn turns tutor tutoring tv twelve twenty twice twins twisted two type typed tyre tyres ugh umbrella unclaimed uncle under underground understand undo uniform units unknown unless unpaid unplug unpublished unreal unresolved unsubscribed unsure until unusual up update updated updates updating upgrade upgraded upgrades upload uploading upset upstairs urgently us use used useful useless users using usual usually vaccination vaccine vacuum valid value vegetables vehicle verification verify very vet vets view viewed village vinegar violation violin vip virgin virus viruses visa vision visit visiting vodka voice volleyball vote waffle wait waiting wake walk walkies walking wall wallet wallpaper wanna want wanted wants ward wardrobe warn warning warrant warranty wash washer wasn't wasp watch watching water waterlogged way we'd we'll we're we've wear weather wedding wednesday weeds week weekend weekly weeks weight welcome well wellness went were weren't west wet what whatcha whatever wheel when where which while whiskers whisky whistle white who whoever whole whoops why wi widow wife wifi will win window windows windy wine winner winter wipe wipes wish with withdrawn within without wolf woman won won't wonder wonderful wood woods woof word words work workday working works world worried worry would wouldn't wow wrapping wrist write wrong xmas y'all yall yard yeah year yearly yellow yep yes yesterday yet yikes yoga yoghurt yogurt york you you'd you'll you're you've young your yours yourself yum yummy yup zoo".split(' '));
  const SHARED = new Set('a i in is was so an am as at me no to do on or he her has had man war van den der die das bin son sin con sale come pan pare mat bat hat ten kan we per via pro la le de el al se si te tu un una dit het ma mai main sun hum ho hai ka ki ko ke par bank bill call phone number otp sms app kyc link click lottery urgent code account email online video mobile mama mamma papa beta mam ok okay hi bye please light internet password whatsapp premium expire vitale carte note support service parking hotel taxi menu normal total final original information patient message photo client adresse mail bon grand petit pour comment fin dans avec dame gift rot hand land arm warm wind all fast bald gang rat kind mode minute block ciao ta finale film bus band festival santa salon tram metro pizza pasta'.split(' ')); // turn up in many languages, so they prove nothing
  const everyday = w => [w, w.replace(/'s?$/, ''), w.replace(/s$/, ''), w.replace(/es$/, ''), w.replace(/ies$/, 'y'), w.replace(/e?d$/, ''), w.replace(/d$/, ''), w.replace(/ing$/, ''), w.replace(/ing$/, 'e'), w.replace(/ly$/, '')].some(x => EVERYDAY.has(x));
  const ENGLISH = /\b(?:the|you|your|is|are|for|and|this|we|with|have|please|hi|hey|hello|to|my|of|it|from|now|here|not)\b/;

  function analyse(text) {
    const res = { verdict: 'empty', type: 'generic', score: 0, findings: [], links: [], good: [], wants: [], foreign: false };
    if (!text || !text.trim()) return res;
    text = String(text).slice(0, 60000);
    const { s, map } = tidy(text);
    const guarded = s.replace(PROTECTIVE, x => ' '.repeat(x.length));
    const back = (a, b) => [map[a], map[b - 1] + 1];

    const links = findLinks(s).map(l => ({ ...dissect(text.slice(...back(l.start, l.end)).replace(/[\u00ad\u200b-\u200f\u2060-\u2064\ufeff\u202a-\u202e]/g, '')), span: back(l.start, l.end) }));
    let prose = s; // links are judged as links, not as sentences
    for (const l of findLinks(s)) prose = prose.slice(0, l.start) + ' '.repeat(l.end - l.start) + prose.slice(l.end);
    const guardedProse = guarded.split('').map((c, i) => prose[i] === ' ' ? ' ' : c).join('');

    for (const r of RULES) {
      const spans = [], src = GUARDED.has(r.id) ? guardedProse : prose;
      for (const re of r.res) for (const m of src.matchAll(re)) { if (m[0].trim()) spans.push(back(m.index, m.index + m[0].trimEnd().length)); if (spans.length > 5) break; }
      if (spans.length) res.findings.push({ id: r.id, w: r.w, title: r.title, why: r.why, spans });
    }

    const has = id => res.findings.some(f => f.id === id), drop = (...ids) => { res.findings = res.findings.filter(f => !ids.includes(f.id)); };
    if (!has('money-ask') && !has('secret') && !has('hush') && !/\b(?:money|cash|pay|lawyer|bail for)\b/.test(prose)) drop('trouble'); // bad news on its own isn't a scam
    if (!has('trouble') && !has('new-number') && !has('money-ask')) drop('hush');
    if (!has('money-ask') && !has('new-number')) drop('excuse');
    if (has('new-number') && !has('money-ask') && !/\bnew number\b|\bthis number\b|\b(?:message|text|msg|whatsapp|ring|call) me\b|\bwhatsapp\b|\b(?:money|pay|transfer|favou?r|reply|changed my number)\b/.test(prose)) drop('new-number'); // people do just lose phones

    for (const l of links) l.trusted = !!l.official || GOV.test(l.host);
    if (links.length && links.every(l => l.trusted)) drop('court', 'grant');
    if (OWN_APP.test(prose) && links.every(l => l.trusted) && !has('call') && !res.findings.some(f => f.w >= 4)) { // sends you somewhere you already trust
      drop('credentials', 'threat', 'hurry');
      res.good.push('It points you to an app or number you already have, not to a link or number of its own.');
    }

    const seen = new Map();
    for (const l of links) {
      for (const f of l.flags) {
        if (seen.has(f.id)) { seen.get(f.id).spans.push(l.span); continue; }
        const g = { id: f.id, w: f.w, title: f.title, why: f.why, spans: [l.span], link: true, brand: f.brand };
        seen.set(f.id, g); res.findings.push(g);
      }
      if (l.official) res.good.push(`The link really does go to ${l.official.name} (${l.owner}).`);
      else if (l.trusted) res.good.push(`The link goes to a real government address (${l.owner}).`);
    }

    // who it says it's from, against the address it came from
    const named = BRANDS.filter(b => b.words.test(s));
    for (const m of s.matchAll(/(?<![\w.+-])[\w.+-]{1,64}@((?:[\w-]+\.)+[a-z]{2,})/g)) {
      const dom = m[1], line = s.slice(s.lastIndexOf('\n', m.index) + 1, m.index), claimed = BRANDS.find(b => b.words.test(line));
      const bad = brandFlag(dom) || (claimed && !official(claimed, dom) ? { brand: claimed } : null);
      if (bad) { res.findings.push({ id: 'sender', w: 4, title: `Not ${bad.brand.name}’s email address`, why: `It says ${bad.brand.name}, but it was sent from “${owner(dom)}”. The name on an email can be anything; the part after the @ is what counts.`, spans: [back(m.index, m.index + m[0].length)], brand: bad.brand }); break; }
    }
    const brandHit = res.findings.some(f => f.brand);
    if (!brandHit && named.length && links.length) {
      const b = named[0], stray = links.find(l => !l.trusted && !SHORT.has(l.owner)), at = s.search(b.words);
      if (stray && !links.some(l => official(b, l.host)) && (at < 30 || res.findings.length)) {
        res.findings.push({ id: 'mismatch', w: 2.5, title: `The link isn’t ${b.name}’s`, why: `The message talks about ${b.name}, but the link opens “${stray.owner}”.`, spans: [stray.span], brand: b });
      }
    }

    const ownLink = l => { const n = squash(owner(l.host).split('.')[0]); return n.length > 3 && !l.flags.length && squash(prose).includes(n); }; // the link carries the sender's own name

    // a famous name broken up or respelled to get past spam filters
    for (const m of prose.matchAll(/[a-z0-9]+(?:[._*][a-z0-9]+)*/g)) {
      const plain = m[0].replace(/[._*]/g, ''), read = /\d/.test(plain) ? unleet(plain) : plain;
      const b = m[0] !== read && read.length > 3 && BRANDS.find(x => x.tokens.includes(read));
      if (b) { res.findings.push({ id: 'disguised', w: 4, title: `Writes ${b.name} in a strange way`, why: 'Real companies spell their own name properly. Scammers break it up so spam filters don’t notice.', spans: [back(m.index, m.index + m[0].length)], brand: b }); break; }
    }

    // the hook, then the ask
    const stray = links.find(l => !l.trusted), hook = HOOKS.map(([k, re]) => [k, re.exec(prose)]).find(([, m]) => m);
    if (stray && hook) {
      const [kind, m] = hook, known = ownLink(stray);
      const [w, title, why] = PATTERN[kind];
      res.findings.push({ id: 'pattern', w: known ? 1.5 : w, title, why: known ? why : `${why} And nothing in the message matches the name “${stray.owner}”.`, spans: [back(m.index, m.index + m[0].length), stray.span], link: true });
    }
    const nameless = YOURS.exec(prose), task = hook && (hook[0] !== 'lure');
    if (nameless && !named.length && !signed(text) && ((stray && task && !ownLink(stray)) || has('credentials') || has('threat')))
      res.findings.push({ id: 'unnamed', w: 2, title: 'Never says who it’s from', why: 'A real company tells you its name. This one says “your account” or “your parcel” and hopes you’ll fill in the rest.', spans: [back(nameless.index, nameless.index + nameless[0].length)] });
    if (has('threat') && has('hurry')) res.findings.push({ id: 'ultimatum', w: 1, title: 'A threat with a countdown', why: 'Real companies give you weeks and several letters, not hours and one text.', spans: res.findings.filter(f => f.id === 'threat' || f.id === 'hurry').flatMap(f => f.spans.slice(0, 1)) });
    const fee = FEE.exec(prose), reward = REWARD.exec(prose);
    if (fee && reward) res.findings.push({ id: 'advance', w: 4, title: 'Pay a little to get a lot', why: 'Real lenders, buyers and prize-givers take their costs out of the money. If you have to pay first, the money isn’t coming.', spans: [back(fee.index, fee.index + fee[0].length), back(reward.index, reward.index + reward[0].length)] });

    for (const [id, says, re] of WANTS) { const m = re.exec(id === 'quiet' ? prose : guardedProse); if (m && !res.wants.some(w => w.id === id)) res.wants.push({ id, says, span: back(m.index, m.index + m[0].length) }); }
    if (stray) res.wants.splice(1, 0, { id: 'link', says: 'a tap on a link', span: stray.span });

    // a language we can't read must never come back "clear"
    const letters = prose.match(/\p{L}/gu) || [], latin = letters.filter(c => /[a-z\u00c0-\u024f]/.test(c)).length;
    const words = prose.match(/[\p{L}']+/gu) || [];
    const other = words.filter(w => OTHER.has(w)).length, english = words.filter(w => ENGLISH.test(w)).length;
    const vote = words.slice(0, 400).filter(w => w.length > 1 && !SHARED.has(w)), known = vote.filter(everyday).length, unknown = vote.length - known;
    res.foreign = letters.length >= 6 && ((unknown >= 2 && known * 3 < unknown) || latin / letters.length < .7 || (words.length >= 8 && !english) || (other >= 2 && other > english) || (words.length >= 3 && !english && words.filter(w => /[^a-z']/.test(w)).length >= 2));

    res.links = links;
    res.score = Math.round(res.findings.reduce((n, f) => n + f.w, 0) * 10) / 10;
    const lone = res.findings.length === 1 && !res.findings[0].link && res.findings[0].w <= 2 && (!links.some(l => !l.trusted && !ownLink(l)) || res.findings[0].id === 'hurry'); // one weak sign means little
    res.verdict = res.score >= 5 ? 'wolf' : (res.score >= 2 && !lone) || res.foreign ? 'fog' : 'clear';
    const got = new Set(res.findings.map(f => f.id)), brand = (res.findings.find(f => f.brand) || {}).brand || named[0];
    const byWords = TYPES.find(([, is]) => is(s, got));
    const strong = ['blackmail', 'family', 'tech', 'money', 'prize', 'romance'];
    if (byWords && strong.includes(byWords[0])) res.type = byWords[0];
    else if (brand) res.type = brand.type;
    else if (byWords) res.type = byWords[0];
    if (res.verdict === 'clear') res.type = /\b\d{4,8}\b/.test(prose) && /\b(?:code|otp|passcode)\b/.test(prose) ? 'code' : 'generic';
    res.findings.sort((a, b) => b.w - a.w || !!b.link - !!a.link);
    return res;
  }

  // Who stands behind the glass, once the wording, Claude (if asked) and the person's own answers are all in.
  // answers: true, false or undefined for "does it want something?", "is it a surprise, or someone you've never met?" and "is there a threat if you wait?"
  function decide(r, ai, answers) {
    const [ask, surprise, threat] = answers, wants = r.wants.length > 0, said = answers.filter(Boolean).length;
    const known = surprise === false; // someone they already deal with: worth a phone call, not a wolf
    if (r.verdict === 'wolf' || ai === 'scam' || (!known && said + (wants && ask === undefined ? 1 : 0) >= 2)) return 'wolf';
    if (r.verdict === 'fog' || ai === 'unsure') return 'fog';
    if (known && threat === false) return 'clear';
    return said || (wants && ai !== 'no_signs') ? 'stranger' : 'clear';
  }

  // Cut a message into plain and highlighted pieces. Each piece lists the findings that touch it.
  function marks(text, findings) {
    const cuts = new Set([0, text.length]);
    for (const f of findings) for (const [a, b] of f.spans) { cuts.add(a); cuts.add(b); }
    const at = [...cuts].sort((a, b) => a - b), out = [];
    for (let i = 0; i < at.length - 1; i++) {
      const ids = findings.filter(f => f.spans.some(([a, b]) => a <= at[i] && b >= at[i + 1])).map(f => f.id);
      out.push({ text: text.slice(at[i], at[i + 1]), ids });
    }
    return out;
  }

  // What a QR code would do if you followed it
  function readQr(p) {
    p = p.trim();
    const q = i => { try { return new URLSearchParams(p.split('?')[1] || '').get(i) || ''; } catch { return ''; } };
    if (/^upi:/i.test(p)) return { kind: 'payment', says: `This code sends ${q('am') ? `${q('am')} ${/^INR$/i.test(q('cu') || 'INR') ? 'rupees' : q('cu')}` : 'money'} from you to ${q('pa')}${q('pn') ? `, who calls themselves “${q('pn')}”` : ''}. You never scan a code or enter a PIN to receive money.` };
    if (/^(bitcoin|ethereum|litecoin|solana|tron|lightning):/i.test(p)) return { kind: 'payment', says: `This code sends ${p.split(':')[0].toLowerCase()} from your wallet${q('amount') ? ` (${q('amount')})` : ''}. Crypto payments can’t be reversed.` };
    if (/^000201/.test(p)) return { kind: 'payment', says: 'This is a payment code. Scanning it in a banking app sends money from you to whoever made it. Check the name on your screen before you approve.' };
    if (/^2@|^sgnl:\/\/linkdevice|^tg:\/\/login/i.test(p)) return { kind: 'login', says: 'This code links your chat account to someone else’s computer. Only scan it if you opened the login page yourself, on your own computer.' };
    if (/^WIFI:/i.test(p)) { const n = /(?:^|;|:)S:((?:\\.|[^;])*)/i.exec(p.slice(5).replace(/^/, ';')); return { kind: 'wifi', says: `This code joins the Wi-Fi network “${n ? n[1].replace(/\\(.)/g, '$1') : 'unnamed'}”. Ask staff if that’s the right name.` }; }
    if (/^(tel|sms|smsto):/i.test(p)) return { kind: 'phone', says: `This code calls or texts ${p.split(':')[1]}. Some numbers charge a lot. Look the number up first.` };
    if (/^(BEGIN:VCARD|MECARD:)/i.test(p)) return { kind: 'contact', says: 'This code saves a contact to your phone. Check the name and number before you save it.' };
    if (/^https?:\/\//i.test(p) || findLinks(p).some(l => l.start === 0 && l.end === p.length)) return { kind: 'link', says: 'This code opens a web page. Here’s where it really goes.' };
    return { kind: 'text', says: 'This code holds plain text.' };
  }

  // words read off a screenshot arrive as short lines: join them, mend a link split over two, drop the clock and battery
  function fromPicture(words) {
    let out = '';
    for (const raw of String(words || '').split('\n')) {
      // a slash is easily misread as l, I or |
      const line = raw.trim().replace(/\b(https?) ?: ?[\/lI|] ?[\/lI|] ?/g, '$1://')
        .replace(/((?:https?:\/\/|www\.)[\w.-]+\.(?:com|net|org|info|top|xyz|shop|site|online|link|click|live|vip|icu|app|biz|club|store))[lI|](?=[\w-]+(?:\s|$))/g, '$1/');
      if (!line || /^(?:\d{1,2}[:.]\d{2}(?: ?[ap]\.?m\.?)?|\d{1,3} ?%|[2-5]G\+?|LTE)$/i.test(line)) continue;
      const link = /(?:https?:\/\/|www\.)\S*$/i.exec(out)?.[0], next = line.split(/\s/)[0];
      const split = link && (/[-./_=&?%]$/.test(link) || /^[\w-]+(?:\.[a-z]{2,}|\/)/i.test(next));
      out += (out && !split ? ' ' : '') + line;
    }
    // in mostly Latin text, a stray А or С is the reader's guess, not the sender's trick
    const twins = 'АВЕКМНОРСТХУаеорсухіѕјΑΒΕΖΗΙΚΜΝΟΡΤΥΧο', latin = 'ABEKMHOPCTXYaeopcyxisjABEZHIKMNOPTYXo';
    const count = re => (out.match(re) || []).length;
    return count(/[a-z]/gi) > 2 * count(/[\u0370-\u04ff]/g) ? out.replace(/[\u0370-\u04ff]/g, c => latin[twins.indexOf(c)] || c) : out;
  }

  const api = { owner, dissect, findLinks, analyse, decide, marks, readQr, fromPicture };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(typeof self !== 'undefined' ? self : this);
