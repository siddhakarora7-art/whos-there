// The words for the App Store and Google Play have to fit their limits.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const l = JSON.parse(fs.readFileSync(`${__dirname}/store/listing.json`));
const fits = { name: [l.name, 30], subtitle: [l.appStore.subtitle, 30], promotionalText: [l.appStore.promotionalText, 170], keywords: [l.appStore.keywords, 100], shortDescription: [l.googlePlay.shortDescription, 80], description: [l.description, 4000] };
for (const [k, [text, most]] of Object.entries(fits)) test(`${k} fits in ${most} characters`, () => assert.ok(text.length > 0 && text.length <= most, `${text.length}`));
test('every country promised has its own helplines', () => {
  const { COUNTRIES } = require('./content.js');
  for (const c of ['us', 'uk', 'in', 'ca', 'au']) assert.ok(COUNTRIES[c]);
  assert.equal(Object.keys(COUNTRIES).length, 6);
});
