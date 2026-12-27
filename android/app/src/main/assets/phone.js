// The bridge between the page and the Android app: what window.phone is on the iPhone.
{
  const waiting = {};
  let n = 0;
  // room for the clock and the bottom bar; set here so it's right from the very first moment
  window.phoneRoom = (top, bottom) => { const s = document.documentElement.style; s.setProperty('--st', top + 'px'); s.setProperty('--sb', bottom + 'px'); };
  phoneRoom(...JSON.parse(android.room()));
  window.phoneRead = (id, words) => { const [ok, no] = waiting[id]; delete waiting[id]; words === null ? no(new Error('unreadable')) : ok(words); };
  window.phone = {
    sharing: false,
    shared: JSON.parse(android.shared()),
    read: picture => new Promise((ok, no) => { waiting[++n] = [ok, no]; android.read(n, picture); }),
    copy: text => android.copy(text)
  };
}
