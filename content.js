// Everything the app says about scams, safety steps, emergencies and helplines.
(function (root) {
  'use strict';

  // who the wolf is dressed as, and what to do about it
  const TYPES = {
    parcel: { wolf: 'It’s a wolf in a courier’s cap', scam: 'This has the marks of a fake delivery message.', short: 'a delivery company',
      next: ['Don’t tap the link or pay the “fee”.', 'Expecting something? Open the shop’s or courier’s own app and look up your order there.'] },
    bank: { wolf: 'It’s a wolf in a banker’s bowler', scam: 'This has the marks of someone pretending to be your bank.', short: 'a bank',
      next: ['Don’t use any link or number in the message.', 'Call the number on the back of your card and ask if the message is real.'] },
    family: { wolf: 'It’s a wolf in Grandma’s bonnet', scam: 'This has the marks of someone pretending to be family or a friend.', short: 'a relative or friend',
      next: ['Don’t send money, and don’t save the new number yet.', 'Ring them on the number you’ve always had. No answer? Ask something only they would know.'] },
    tech: { wolf: 'It’s a wolf in a support headset', scam: 'This has the marks of a fake tech support scam.', short: 'tech support',
      next: ['Don’t call the number or install anything. Close the page or hang up.', 'If the pop-up won’t go away, restart your device. That’s safe to do.'] },
    official: { wolf: 'It’s a wolf in an officer’s cap', scam: 'This has the marks of someone pretending to be the government or police.', short: 'the government or police',
      next: ['Don’t pay, and don’t reply. Real officials don’t threaten arrest by message or take gift cards.', 'Look up the department’s official website yourself and ask them.'] },
    prize: { wolf: 'It’s a wolf in a party hat', scam: 'This has the marks of a fake prize.', short: 'a prize or giveaway',
      next: ['Don’t claim it. Real prizes never need a fee, a card number or a password.', 'Delete the message and block the sender.'] },
    money: { wolf: 'It’s a wolf in a top hat', scam: 'This has the marks of an investment or job scam.', short: 'a recruiter or investor',
      next: ['Don’t send a deposit, even a small one, and don’t move to another chat app.', 'Look the company up yourself and call them on a number from their official site.'] },
    romance: { wolf: 'It’s a wolf with a rose in its teeth', scam: 'This has the marks of a romance scam.', short: 'someone looking for love',
      next: ['Don’t send money, gift cards or travel costs, whatever the story.', 'Show the messages to a friend. A fresh pair of eyes helps.'] },
    blackmail: { wolf: 'It’s a wolf in a burglar’s mask', scam: 'This has the marks of a blackmail scam. Most are sent to thousands of people at once.', short: 'a blackmailer',
      next: ['Don’t pay and don’t reply.', 'Take a screenshot, then block the sender.'] },
    generic: { wolf: 'It’s a wolf in sheep’s clothing', scam: 'This has the marks of a scam.', short: 'someone trustworthy',
      next: ['Don’t tap, reply or pay.', 'If it might matter, contact the company or person yourself, using details you already had.'] }
  };
  TYPES.account = { ...TYPES.generic, scam: 'This has the marks of a fake account warning.', short: 'a company you have an account with',
    next: ['Don’t sign in through the message.', 'Open the company’s own app, or type its address yourself. A real problem will show up there.'] };

  const EXAMPLES = [
    { name: 'Parcel text', text: 'SwiftPost: Your parcel is being held due to an unpaid customs fee of £1.99. Pay within 24 hours to avoid return: https://swiftpost.com.parcel-fee.top/pay' },
    { name: '“Hi Mum”', text: 'Hi Mum, I dropped my phone in the sink so this is my new number for now. Can you message me on WhatsApp? I need to pay a bill urgently and I’m locked out of my banking app x' },
    { name: 'Job offer', text: 'Hello! I’m Lisa from HR. We have simple online work, 1-2 hours a day, daily pay $200-$500. No experience needed. Add me on Telegram to start today.' },
    { name: 'Virus pop-up', text: 'WARNING! Your computer is infected with 5 viruses. Do not shut down your device. Call Support immediately on 1-888-555-0147.' },
    { name: 'A friend', text: 'Hey, are we still on for dinner at 7 on Friday? I’ll bring dessert.' }
  ];

  const DEVICES = { iphone: 'iPhone', android: 'Android', mac: 'Mac', windows: 'Windows' };
  // `find` is what to type into the device's own settings search if the menus have moved
  const LOCKS = [
    { id: 'updates', part: 'New hinges', name: 'Turn on automatic updates', mins: 3, find: 'software update',
      why: 'Most break-ins use holes that were fixed months ago. Updates are the fix.',
      how: { iphone: ['Open Settings › General › Software Update.', 'Tap Automatic Updates and turn on Automatically Install.'],
        android: ['Open Settings › System › Software update. On a Samsung, it’s Settings › Software update.', 'In the Play Store, tap your picture › Settings › Network preferences and turn on auto-update.'],
        mac: ['Open System Settings › General › Software Update.', 'Click the ⓘ beside Automatic Updates and turn everything on.'],
        windows: ['Open Start › Settings › Windows Update and choose Check for updates.', 'Install anything it finds, and make sure updates aren’t paused.'] } },
    { id: 'screen', part: 'Front lock', name: 'Lock your screen properly', mins: 3, find: 'passcode',
      why: 'If someone picks up your phone, this is all that stands between them and your bank.',
      how: { iphone: ['Open Settings › Face ID & Passcode. Use at least six digits, and not a birthday.', 'On the same page, turn on Stolen Device Protection.'],
        android: ['Open Settings › Security & privacy and set a screen lock with at least six digits, plus your fingerprint or face.', 'Then open Settings › Google › All services › Theft protection and turn it on.'],
        mac: ['Open System Settings › Lock Screen and require a password soon after the screen turns off.', 'Lock it yourself any time with Control + Command + Q.'],
        windows: ['Open Start › Settings › Accounts › Sign-in options. Choose PIN, face or fingerprint, then Set up.', 'Lock it yourself any time with Windows key + L.'] } },
    { id: 'email', part: 'Deadbolt', name: 'Give your email its own strong password', mins: 10, find: 'password', all: true,
      why: 'Your email can reset the password to everything else. Protect it first and best.',
      how: { all: ['Go to your email account’s security page and choose a new password: four random words, used nowhere else.', 'Check the recovery phone number and email are yours.', 'Look at the list of signed-in devices and sign out any you don’t recognise.'] } },
    { id: 'twostep', part: 'Door chain', name: 'Add a second step to signing in', mins: 10, find: 'two-factor',
      why: 'Even with your password, a stranger still can’t get in. Do email first, then your bank, then social media.',
      how: { iphone: ['For your Apple Account: Settings › your name › Sign-In & Security › Two-Factor Authentication.', 'For other accounts, look for “passkey” or “two-step” in their security settings. Save the backup codes on paper.'],
        android: ['For your Google Account: Settings › Google › Manage your Google Account › Security › 2-Step Verification.', 'For other accounts, look for “passkey” or “two-step” in their security settings. Save the backup codes on paper.'],
        mac: ['For your Apple Account: System Settings › your name › Sign-In & Security.', 'For other accounts, look for “passkey” or “two-step” in their security settings. Save the backup codes on paper.'],
        windows: ['For your Microsoft account: sign in at account.microsoft.com › Security and turn on two-step verification.', 'For other accounts, look for “passkey” or “two-step” in their security settings. Save the backup codes on paper.'] } },
    { id: 'passwords', part: 'Key safe', name: 'Let a password manager remember for you', mins: 15, find: 'passwords',
      why: 'One stolen password shouldn’t open ten doors. A manager makes a different one for every site, and won’t fill them in on a fake site.',
      how: { iphone: ['Open the Passwords app that comes with your iPhone.', 'Check its Security section and change any password it says is reused or leaked.'],
        android: ['Open Settings and search for “Password Manager” to find Google’s built-in one.', 'Run its checkup and change any password it says is reused or leaked.'],
        mac: ['Open the Passwords app that comes with your Mac.', 'Check its Security section and change any password it says is reused or leaked.'],
        windows: ['Use the password manager built into your browser, or a well-known separate app.', 'Run its password check and change any that are reused or leaked.'] } },
    { id: 'find', part: 'Porch light', name: 'Make sure you can find a lost device', mins: 3, find: 'find my',
      why: 'If it goes missing you can see where it is, lock it, or wipe it from any other device.',
      how: { iphone: ['Open Settings › your name › Find My › Find My iPhone and turn it on.', 'Try it once: sign in at icloud.com/find on another device.'],
        android: ['Open Settings › Security & privacy › Lost device protection › Find Hub and check it’s on. On an older phone, it’s Settings › Google › All services › Find Hub.', 'Try it once: go to google.com/android/find on another device.'],
        mac: ['Open System Settings › your name › iCloud and turn on Find My Mac.', 'Try it once: sign in at icloud.com/find on another device.'],
        windows: ['Open Start › Settings › Privacy & security › Find my device and turn it on. It needs Location to be on too.', 'Try it once: sign in at account.microsoft.com/devices.'] } },
    { id: 'backup', part: 'Awning', name: 'Keep a copy of what matters', mins: 10, find: 'backup',
      why: 'With a backup, a lost phone or locked files is a nuisance, not a disaster.',
      how: { iphone: ['Open Settings › your name › iCloud › iCloud Backup and turn it on.', 'Tap Back Up Now and check the date changes.'],
        android: ['Open Settings › Google › All services › Backup and restore › Backup. On a Samsung, you can also use Settings › Accounts and backup.', 'Turn it on and tap Back up now.'],
        mac: ['Plug in an external drive and open System Settings › General › Time Machine.', 'Add the drive as a backup disk and let the first copy finish.'],
        windows: ['Click Start, type “backup” and open Windows Backup. Turn on the folders you want to keep, then choose Back up.', 'For photos you can’t lose, copy them to an external drive too.'] } },
    { id: 'safeword', part: 'Doorbell', name: 'Agree a family safe word', mins: 5, find: '', all: true,
      why: 'A voice can now be faked from a short clip. A word only your family knows can’t be.',
      how: { all: ['Pick an odd word or question with the people closest to you. Say it in person, not by text.', 'Agree the rule: any call asking for money gets asked for the word.', 'No word, no money. Hang up and ring back on the usual number.'] } }
  ];

  const GO = (plan, label) => ({ plan, label });
  const PLANS = [
    { id: 'link', name: 'I tapped a link or scanned a code', calm: 'If you didn’t type anything in or install anything, you’re very likely fine. Let’s make sure.',
      steps: [
        { t: 'Close the page', d: 'Don’t fill anything in or press any buttons on it, even “Cancel”. Just close it.' },
        { t: 'Did you type or install anything?', d: 'If you gave away something, switch to the plan for that. It matters more than this one.', go: [GO('password', 'I typed a password'), GO('money', 'I gave card or bank details'), GO('remote', 'I installed something')] },
        { t: 'Delete anything it downloaded', d: 'Look in your Downloads or Files. Delete the file without opening it, then empty the bin.' },
        { t: 'Update and scan', d: 'Install any waiting updates and restart. On Windows, open Windows Security › Virus & threat protection › Scan options and run a Full scan. On Android, open the Play Store, tap your picture, then Play Protect, and check that scanning is on. iPhones only need the update.' },
        { t: 'Report the message', d: '{reportMsg}' },
        { t: 'Keep an eye out for two weeks', d: 'Watch your bank and email for anything you don’t recognise. Expect more scam messages: tapping tells them someone’s there.' }] },
    { id: 'password', name: 'I gave away a password', calm: 'This can be fixed. The aim is to change the lock before they use the key.',
      steps: [
        { t: 'Change that password now', d: 'Open the real app, or type the website’s address yourself. Don’t use any link from the message.' },
        { t: 'Sign everyone else out', d: 'In the account’s security settings, choose “Sign out of all devices”. This removes them if they’re already in.' },
        { t: 'Change it everywhere else you used it', d: 'Start with your email, then your bank. They’ll try the same password on other sites within hours.' },
        { t: 'Turn on two-step sign-in', d: 'With a second step, the old password is useless to them.' },
        { t: 'Check what they might have changed', d: 'Look at the recovery phone and email, and any mail forwarding rules. Remove anything that isn’t yours.' },
        { t: 'Was it a work account?', d: 'Tell your IT team right away. They’d much rather know, and minutes count for them.' }] },
    { id: 'money', name: 'I sent money or gave card details', calm: 'Act on the first step now. Banks can sometimes stop a payment if you’re quick.',
      steps: [
        { t: 'Call your bank now', d: '{bank}', say: 'I’ve been scammed and I need to stop a payment. It was [amount], sent at [time], to [name or account]. Please try to recall it, and block my card.' },
        { t: 'Freeze your card yourself', d: 'Most banking apps have a “freeze” switch. Use it while you’re waiting on the phone.' },
        { t: 'Paid another way?', d: 'Gift card: call the company on the card, and keep the card and receipt. Money transfer: call that company and ask them to reverse it. Crypto: tell the exchange you used. Cash or a card handed to someone: call the police now.' },
        { t: 'Save the evidence', d: 'Screenshot the messages, the profile, and the payment. Write down names, numbers and times. Don’t delete the chat.' },
        { t: 'Report it', d: '{crime}' },
        { t: 'Ignore anyone who offers to get it back', d: 'People who lost money get targeted again by “recovery agents” asking for a fee. That’s the same scam, second visit.' }] },
    { id: 'code', name: 'I told someone a code', calm: 'They may be signing in right now, so go straight to the account that code was for.',
      steps: [
        { t: 'Was the code from your bank?', d: 'Call the bank first. {bank}', say: 'I gave a security code to someone who called me. Please block my account and check for payments I didn’t make.' },
        { t: 'Get back into the account', d: 'Sign in and change the password. For WhatsApp, open the app and register your number again: that throws them out.' },
        { t: 'Sign out every other device', d: 'Look for “Linked devices” or “Where you’re signed in” and remove everything you don’t recognise.' },
        { t: 'Add a PIN or two-step sign-in', d: 'Then a texted code on its own won’t be enough next time.' },
        { t: 'Warn your contacts', d: 'They often message your friends next, pretending to be you.', say: 'My account was taken over today. If “I” ask you for money or a code, it isn’t me. Please ignore it.' }] },
    { id: 'remote', name: 'I let someone control my device', calm: 'Cutting the connection stops them straight away. Do that first.',
      steps: [
        { t: 'Cut the internet', d: 'Turn off Wi-Fi, or unplug the cable. On a phone, use aeroplane mode. They can’t do anything without it.' },
        { t: 'Hang up', d: 'You don’t owe them an explanation. If they ring back, don’t answer.' },
        { t: 'Call your bank from another phone', d: 'Do this if you opened your bank while they were watching, or they asked for money. {bank}', say: 'Someone had remote control of my device while I was logged in. Please lock my online banking and check recent payments.' },
        { t: 'Remove what they installed', d: 'Uninstall any app they had you add, such as AnyDesk or TeamViewer. Remove anything else you don’t recognise from today.' },
        { t: 'Reconnect, update and scan', d: 'Update your security software, run a full scan, delete what it finds, then restart.' },
        { t: 'Change your passwords from a different device', d: 'Email first, then your bank. Use a device they never touched.' },
        { t: 'Still not sure it’s clean?', d: 'Take it to a repair shop or technician you already trust. Don’t search online for a support number: many of those are scams too.' }] },
    { id: 'locked', name: 'I’m locked out of my account', calm: 'The official recovery pages are the way back in. They’re free, and slower than anyone would like.',
      steps: [
        { t: 'Start at the official recovery page', d: 'Use the same device and place you normally sign in from. It helps prove you’re you.',
          links: [['Google', 'https://g.co/recover'], ['Apple', 'https://iforgot.apple.com'], ['Microsoft', 'https://account.live.com/password/reset'], ['Facebook', 'https://www.facebook.com/hacked'], ['Instagram', 'https://www.instagram.com/hacked']] },
        { t: 'Look for an “undo” email', d: 'Companies email you when a password or address changes. That real email often has a link to reverse it. Check the sender’s address first.' },
        { t: 'Back in? Lock it down', d: 'Change the password, sign out all other devices, and check the recovery phone and email are yours.' },
        { t: 'Turn on two-step sign-in', d: 'This stops them walking straight back in.' },
        { t: 'Tell your contacts', d: 'Use another account or a text.', say: 'I’ve lost control of my account. Please ignore any messages from it, especially ones asking for money or codes.' },
        { t: 'Don’t pay a “recovery expert”', d: 'Anyone in the comments or messages who can “get it back” for a fee is a scammer.' }] },
    { id: 'sim', name: 'My phone suddenly has no signal', calm: 'It may just be a fault. But if it’s out of the blue, someone may have moved your number to their SIM card.',
      steps: [
        { t: 'Call your phone network from another phone', d: 'Use the number on their website or a bill.', say: 'My phone lost service suddenly. Has my SIM been swapped or my number moved? If so, please reverse it and lock my account.' },
        { t: 'Call your bank', d: 'Your number receives bank codes, so tell them it may be in someone else’s hands. {bank}' },
        { t: 'Change your email password over Wi-Fi', d: 'Then sign out all other devices. Your email is what they’ll go for next.' },
        { t: 'Stop using texts for sign-in codes', d: 'Move to an authenticator app or passkeys for email and banking.' },
        { t: 'Put a PIN on your phone account', d: 'Ask your network for a PIN or password that’s needed before any SIM change.' }] },
    { id: 'lost', name: 'My phone was lost or stolen', calm: 'You can lock it from any other device, even borrowed.',
      steps: [
        { t: 'Lock it from another device', d: 'Mark it as lost. Don’t remove it from your account: that takes the lock off.', links: [['iPhone', 'https://www.icloud.com/find'], ['Android', 'https://www.google.com/android/find']] },
        { t: 'Call your phone network', d: 'Ask them to block the SIM so nobody can receive your codes.' },
        { t: 'Call your bank', d: 'Ask them to remove your cards from the phone’s wallet and watch for payments. {bank}' },
        { t: 'Change your email password', d: 'Then sign out the lost device from your account’s device list.' },
        { t: 'Report the theft to the police', d: 'Ask for a reference number for your insurance.' },
        { t: 'Beware the “we found your phone” text', d: 'Thieves send fake messages to get your passcode. Never give it to anyone, and never sign in through a link.' }] },
    { id: 'blackmail', name: 'Someone is threatening me', calm: 'You’re not alone, and this isn’t your fault. People get through this. Take it one step at a time.', urgent: true,
      steps: [
        { t: 'Don’t pay, and stop replying', d: 'Paying almost never ends it. It tells them you’ll pay again.' },
        { t: 'Tell one person you trust', d: 'The threat only works while it’s a secret. If you’re under 18, tell an adult you trust today. You won’t be in trouble.' },
        { t: 'Keep the evidence', d: 'Screenshot the messages, the profile and any payment details. Don’t delete the chat or your account.' },
        { t: 'Block and report them', d: 'Do this in the app where they contacted you, after you’ve saved the evidence.' },
        { t: 'Stop pictures from spreading', d: 'These free services help get private images blocked without anyone having to see them.', links: [['StopNCII.org, for adults', 'https://stopncii.org'], ['Take It Down, if you were under 18 in the picture', 'https://takeitdown.ncmec.org']] },
        { t: 'Report it to the police', d: '{crime}' }] }
  ];

  // What callers ask for. One tap has to be enough, because the person tapping is still on the phone.
  // `type` is only set when the demand alone proves it's a scam; the others could be real, so the advice is to hang up and check.
  const CALLS = [
    { id: 'safe', label: 'Move my money somewhere “safe”', type: 'bank', plan: 'money', say: 'My bank would never ask me to do that. Goodbye.',
      why: 'No bank or police officer ever asks this. The “safe account” belongs to the caller, even if it has your name on it.' },
    { id: 'code', label: 'Read out a code', type: 'account', plan: 'code', say: 'I don’t read out codes. Goodbye.',
      why: 'That code is the key to your account. Nobody who really works there needs it from you.' },
    { id: 'remote', label: 'Install an app or share my screen', type: 'tech', plan: 'remote', say: 'I’ll get someone I know to look at it. Goodbye.',
      why: 'It lets them see and use your device. Tech companies don’t ring out of the blue to say something’s wrong.' },
    { id: 'gift', label: 'Buy gift cards, or pay in crypto', type: 'money', plan: 'money', say: 'I don’t pay that way. Goodbye.',
      why: 'No real company or government office insists on being paid like this. Scammers do, because it’s so hard to get back.' },
    { id: 'courier', label: 'Give cash or my card to someone', type: 'official', plan: 'money', say: 'I’m not handing anything over. Goodbye.',
      why: 'Banks and the police never send someone to collect cash, cards or PINs, for any reason.' },
    { id: 'arrest', label: 'Pay now or be arrested or cut off', type: 'official', plan: 'money', say: 'I’ll ring your office myself. Goodbye.',
      why: 'Real officers don’t arrest people by phone or video call, and paying never makes a real charge go away.' },
    { id: 'family', label: 'Help a relative who’s in trouble', type: '', plan: 'money', say: 'What’s our family word?',
      why: 'A voice can be copied from a short clip online. Hang up and ring them on their usual number, even if it sounds just like them.' },
    { id: 'details', label: 'My card, bank or ID details', type: '', plan: 'money', say: 'I’ll ring you back on the number on my card. Goodbye.',
      why: 'They rang you, so you can’t know who it is. The number on your screen proves nothing: it can be faked.' },
    { id: 'secret', label: 'Stay on the line, or tell nobody', type: 'generic', plan: '', say: 'I’m going to talk to someone first. Goodbye.',
      why: 'They know that one chat with a person you trust would end this. A real caller never minds.' },
    { id: 'else', label: 'Something else', type: '', plan: '', say: 'I’ll check and ring you back. Goodbye.',
      why: 'You never have to decide on the phone. Whoever it is, you can hang up, check, and ring them back.' }
  ];

  const COUNTRIES = {
    us: { name: 'United States', emergency: '911', reportCall: 'Report the call at ReportFraud.ftc.gov, then block the number.', bank: 'Use the number on the back of your card.',
      reportMsg: 'Forward the text to 7726 (it spells SPAM), then delete it. For email, use your mail app’s “Report phishing” button.',
      crime: 'Report it to the FTC at ReportFraud.ftc.gov. If your identity was stolen, IdentityTheft.gov gives you a recovery plan.',
      lines: [['Report fraud (FTC)', '1-877-382-4357', 'https://reportfraud.ftc.gov'], ['Identity theft recovery', '', 'https://www.identitytheft.gov'], ['Online crime and blackmail (FBI)', '1-800-225-5324', 'https://tips.fbi.gov']] },
    uk: { name: 'United Kingdom', emergency: '999', reportCall: 'Text 7726 with the word “Call” and the number that rang you. Then block it.', bank: 'Dial 159, which connects you to most UK banks, or use the number on the back of your card.',
      reportMsg: 'Forward the text to 7726, or the email to report@phishing.gov.uk. Both are free.',
      crime: 'Report it to Report Fraud, which replaced Action Fraud, on 0300 123 2040. In Scotland, call the police on 101.',
      lines: [['Your bank’s fraud team', '159', 'https://stopscamsuk.org.uk/159'], ['Report Fraud', '0300 123 2040', 'https://www.reportfraud.police.uk'], ['Police Scotland', '101', 'https://www.scotland.police.uk']] },
    in: { name: 'India', emergency: '112', reportCall: 'Report the call on Chakshu at sancharsaathi.gov.in, then block the number.', bank: 'Call 1930, the national cyber crime helpline, straight away so the money can be frozen. Then call the number on the back of your card.',
      reportMsg: 'Report the call, SMS or WhatsApp message on Chakshu at sancharsaathi.gov.in, then block the sender.',
      crime: 'Call 1930 and file a complaint at cybercrime.gov.in. Keep the complaint number.',
      lines: [['Cyber crime helpline', '1930', 'https://www.cybercrime.gov.in'], ['Report a scam message (Chakshu)', '', 'https://www.sancharsaathi.gov.in']] },
    ca: { name: 'Canada', emergency: '911', reportCall: 'Tell the Canadian Anti-Fraud Centre on 1-888-495-8501, then block the number.', bank: 'Use the number on the back of your card.',
      reportMsg: 'Forward the text to 7726, then delete it. For email, use your mail app’s “Report phishing” button.',
      crime: 'Report it to your local police and to the Canadian Anti-Fraud Centre on 1-888-495-8501.',
      lines: [['Canadian Anti-Fraud Centre', '1-888-495-8501', 'https://antifraudcentre-centreantifraude.ca']] },
    au: { name: 'Australia', emergency: '000', reportCall: 'Report the call at scamwatch.gov.au, then block the number.', bank: 'Use the number on the back of your card.',
      reportMsg: 'Report it to Scamwatch at scamwatch.gov.au, then delete it.',
      crime: 'Report it to ReportCyber at cyber.gov.au. IDCARE, on 1800 595 160, can help you make a free recovery plan.',
      lines: [['Cyber security hotline, 24 hours', '1300 292 371', 'https://www.cyber.gov.au'], ['IDCARE, identity support', '1800 595 160', 'https://www.idcare.org'], ['Report a scam', '', 'https://www.scamwatch.gov.au/report-a-scam']] },
    xx: { name: 'Somewhere else', emergency: '', reportCall: 'Block the number, and tell your phone company it was a scam call.', bank: 'Use the number on the back of your card.',
      reportMsg: 'Use the “Report” or “Report spam” button in your messages or email app, then block the sender.',
      crime: 'Report it to your local police. Ask if your country has a national fraud or cyber crime reporting service.',
      lines: [] }
  };

  const PRACTICE = [
    { from: 'Text from “Northgate Bank”', text: 'Northgate Bank: A new device has signed in to your account. If this wasn’t you, secure your account now: northgate-secure-login.com', wolf: 'bank', tell: 'The link isn’t the bank’s. “northgate-secure-login.com” is one long name anyone could have bought. The bank’s own app would show a real alert.' },
    { from: 'Text from “Northgate Bank”', text: 'Your code is 771 204. Never share it with anyone, including our staff.', wolf: false, tell: 'It asks for nothing and has no link. If you didn’t try to sign in, though, someone may have your password, so change it.' },
    { from: 'WhatsApp from an unknown number', text: 'Dad it’s me. Broke my phone, using a friend’s. Can you send £340 for the garage? I’ll pay you back tonight x', wolf: 'family', tell: 'New number, sudden bill, no name. Ring your child on their usual number before anything else.' },
    { from: 'Email from your dentist', text: 'Reminder: you have a check-up on Thursday 14 May at 9.20am. Need to change it? Ring the practice as usual.', wolf: false, tell: 'It matches something you booked, there’s no link, and it lets you use the number you already have.' },
    { from: 'Sticker on a parking meter', text: 'PAY HERE: scan the code to avoid a fine. Opens park-quick-pay.top', wolf: 'official', tell: 'Stickers get placed over real codes. A “.top” address isn’t your council. Use the car park’s own app, or coins.' },
    { from: 'Call from “your grandson”', text: 'Gran, I’ve had an accident and I’m at the police station. Please don’t tell Mum. A courier will come round for the cash.', wolf: 'family', tell: 'Panic, secrecy and cash together. The voice may sound right because it can be copied. This is what the family safe word is for.' },
    { from: 'Email from a shop you use', text: 'Your order has shipped and should arrive on Tuesday. You can follow it in the app under “My orders”.', wolf: false, tell: 'No rush, no payment, no link. It sends you to the app you already have.' },
    { from: 'Message on a dating app', text: 'I’ve never felt this close to anyone. I’d fly to you tomorrow, but my card is blocked. Could you cover the ticket? I’ll repay you when we meet.', wolf: 'romance', tell: 'Big feelings, no meeting, then a money problem. It’s sad, and it’s a script.' },
    { from: 'Call from “your bank’s fraud team”', text: 'Someone is in your account right now. We’ve opened a safe account in your name, so let’s move your savings across before they’re gone.', wolf: 'bank', tell: 'There’s no such thing as a safe account. Hang up, then ring the number on your card.' },
    { from: 'Call from “computer support”', text: 'Your computer has been sending us error reports. Please install this small app so I can fix it for you.', wolf: 'tech', tell: 'Tech companies don’t ring you about a problem you didn’t report. The app would let them use your computer.' },
    { from: 'Video call from “a police officer”', text: 'A parcel in your name contains illegal items. You are under digital arrest. Stay on this call and pay the bail now.', wolf: 'official', tell: 'Police don’t arrest anyone by video call or take bail over the phone. The uniform is a costume.' },
    { from: 'WhatsApp group you were added to', text: 'Another great day! Everyone in here is up 40% this month. Start with £200 and our mentor makes the trades for you.', wolf: 'money', tell: 'You didn’t ask to join, and nobody can promise profits. The happy members are usually the same few people.' },
    { from: 'Message from someone buying your bike', text: 'I’ve paid! To receive the money, just enter your card number here: quick-sale-pay.top', wolf: 'money', tell: 'You never need to type in your card number to be paid. Meet in person, or use the marketplace’s own payments.' },
    { from: 'Call from your bank', text: 'Hello, it’s Northgate Bank. We’d like to check a payment with you. Please don’t tell me anything now. Hang up and ring the number on your card.', wolf: false, tell: 'It asks for nothing and sends you to a number you already have. That’s how a real bank can prove itself.' },
    { from: 'Text from your sister, on her usual number', text: 'Can you grab some milk on the way? I’ll pay you back when you get here x', wolf: false, tell: 'It’s her usual number, a small favour, and you’ll see her in person. Nothing here needs checking.' },
    { from: 'Email from your electricity company', text: 'Your December bill is ready. Sign in to your account the way you usually do to see it.', wolf: false, tell: 'No link, no threat, and no amount to panic about. It leaves you to go there yourself.' }
  ];
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a; };
  // one round: five wolves and three genuine knocks, avoiding the last round's where it can
  const deal = (last = []) => { const pick = (w, n) => shuffle(PRACTICE.map((_, i) => i).filter(i => !!PRACTICE[i].wolf === w)).sort((a, b) => last.includes(a) - last.includes(b)).slice(0, n); return shuffle([...pick(true, 5), ...pick(false, 3)]); };

  // sample messages in the visitor's own money and spelling
  const local = (t, c) => { t = c === 'in' ? t.replace(/£(\d+)(\.\d+)?|\$(\d+)/g, (_, a, d, b) => '₹' + (+(a || b) * (d ? 49 : 25)).toLocaleString('en-IN')) : ['us', 'ca', 'au'].includes(c) ? t.replace(/£/g, '$') : t; return c === 'us' || c === 'ca' ? t.replace(/\bMum\b/g, 'Mom').replace(/\bGran\b/g, 'Grandma') : t; };

  // how to keep this on a phone or computer; null when there's nothing useful to offer
  const installWords = ({ installed, inClaude, inApp, canAsk, ready, device }) => installed || inClaude || inApp ? null
    : canAsk && ready ? { button: 'Install the app', text: device === 'android' ? 'It opens like any other app, even with no signal. You can also send it a message from another app’s Share menu.' : 'It opens in its own window, even with no connection.' }
    : device === 'iphone' ? { text: 'In Safari, tap Share, then “Add to Home Screen”. If you can’t see Share, tap the three dots first. It then opens like any other app, even with no signal.' }
    : null;
  const api = { installWords, local, TYPES, EXAMPLES, DEVICES, LOCKS, PLANS, CALLS, COUNTRIES, PRACTICE, deal };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Content = api;
})(typeof self !== 'undefined' ? self : this);
