// The bridge between the page and the Android app: what window.phone is on the iPhone.
{
  const waiting = {};
  let n = 0;
  window.phoneRead = (id, words) => { const [ok, no] = waiting[id]; delete waiting[id]; words === null ? no(new Error('unreadable')) : ok(words); };
  window.phone = {
    sharing: false,
    shared: JSON.parse(android.shared()),
    read: picture => new Promise((ok, no) => { waiting[++n] = [ok, no]; android.read(n, picture); }),
    copy: text => android.copy(text)
  };
}
