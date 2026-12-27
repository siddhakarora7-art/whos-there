# Who’s There?

A friendly guide to spotting scams, for people who don’t think about security for a living.

Your phone is a front door, and every message is someone knocking. Paste a message and look through the peephole: a wolf in disguise, a stranger who wants something, fog when it can’t tell, or a sheep.

- **Check** a message, email, link or QR code. It highlights what gave it away and shows who really owns the link.
- **On a call now?** Tap what the caller wants and get the words to hang up with.
- **Lock up** your phone or computer in eight short steps. Each one adds a lock to your door.
- **Get help** if you’ve already tapped, paid or shared something, one calm step at a time.
- **Practice** with made-up knocks.

## Good to know

- It can miss scams, and it never says a message is safe. If in doubt, contact the sender using details you already had.
- It reads English. For anything else it says it can’t tell, rather than guessing.
- Messages are checked on your own device and aren’t sent anywhere. Your progress, notes and trusted contact stay in your browser. The page loads its fonts from Google Fonts and its QR reader from jsDelivr.
- It isn’t run by, or connected to, any bank, police force or company.

## Running it

Plain HTML, CSS and JavaScript, with nothing to build.

```bash
python3 -m http.server 4173
```

Run the tests with Node:

```bash
node --test
```

`engine.js` does the checking, `content.js` holds the advice and helplines, `art.js` draws the door and its visitors, and `app.js` runs the screens. When it runs inside Claude as an artifact, it can also ask Claude for a second opinion.
