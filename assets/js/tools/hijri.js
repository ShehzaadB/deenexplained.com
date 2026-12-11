/* =========================================================
   DeenExplained — Hijri calendar & date converter
   Uses the browser's built-in Umm al-Qura calendar (Intl). Dates are
   handled at 12:00 UTC so time zones and daylight saving never shift a day.
   ========================================================= */
const HIJRI_MONTHS = ['Muharram', 'Safar', 'Rabi‘ al-Awwal', 'Rabi‘ al-Akhir', 'Jumada al-Ula', 'Jumada al-Akhirah',
  'Rajab', 'Sha‘ban', 'Ramadan', 'Shawwal', 'Dhul-Qa‘dah', 'Dhul-Hijjah'];
const HIJRI_EVENTS = [
  { m: 1, d: 1, name: 'Islamic New Year (1 Muharram)' },
  { m: 1, d: 10, name: 'Day of ‘Ashura (10 Muharram)' },
  { m: 9, d: 1, name: 'First day of Ramadan' },
  { m: 9, d: 21, name: 'Last ten nights of Ramadan begin (the night before 21 Ramadan)' },
  { m: 10, d: 1, name: 'Eid al-Fitr (1 Shawwal)' },
  { m: 12, d: 1, name: 'First ten days of Dhul-Hijjah begin' },
  { m: 12, d: 9, name: 'Day of ‘Arafah (9 Dhul-Hijjah)' },
  { m: 12, d: 10, name: 'Eid al-Adha (10 Dhul-Hijjah)' },
];
const Hijri = (function () {
  let fmt = null;
  try {
    fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { timeZone: 'UTC', day: 'numeric', month: 'numeric', year: 'numeric' });
    if (!/islamic/.test(fmt.resolvedOptions().calendar)) fmt = null;
  } catch (e) { fmt = null; }
  const DAY = 86400000;
  const utcNoon = (y, m, d) => new Date(Date.UTC(y, m - 1, d, 12));
  function toHijri(date) {
    const parts = fmt.formatToParts(date);
    const get = (t) => parseInt((parts.find((p) => p.type === t) || {}).value, 10);
    return { y: get('year') || get('relatedYear'), m: get('month'), d: get('day') };
  }
  const cmp = (a, b) => (a.y - b.y) || (a.m - b.m) || (a.d - b.d);
  function fromHijri(y, m, d) {
    // estimate from the mean lunar year, then step to the exact day
    const epoch = Date.UTC(622, 6, 19, 12);
    let t = epoch + Math.round((y - 1) * 354.36707 + (m - 1) * 29.530589 + (d - 1)) * DAY;
    const target = { y, m, d };
    for (let i = 0; i < 60; i++) {
      const h = toHijri(new Date(t));
      const c = cmp(h, target);
      if (c === 0) return new Date(t);
      t += (c < 0 ? 1 : -1) * DAY * (Math.abs(h.y - y) > 0 || Math.abs(h.m - m) > 1 ? 10 : 1);
    }
    return null; // e.g. 30th of a 29-day month
  }
  function monthLength(y, m) { return fromHijri(y, m, 30) ? 30 : 29; }
  return { supported: !!fmt, toHijri, fromHijri, monthLength, utcNoon, DAY };
})();

document.addEventListener('alpine:init', () => {
  Alpine.data('hijri', () => ({
    supported: Hijri.supported, months: HIJRI_MONTHS,
    today: null, view: { y: 1448, m: 1 }, cells: [], events: [],
    gInput: '', gResult: '', hY: '', hM: 1, hD: 1, hResult: '',

    init() {
      if (!this.supported) return;
      const n = new Date();
      const now = Hijri.utcNoon(n.getFullYear(), n.getMonth() + 1, n.getDate());
      this.today = { g: now, h: Hijri.toHijri(now) };
      this.view = { y: this.today.h.y, m: this.today.h.m };
      this.hY = this.today.h.y; this.hM = this.today.h.m; this.hD = this.today.h.d;
      this.gInput = now.toISOString().slice(0, 10);
      this.build(); this.buildEvents(); this.convertG(); this.convertH();
    },
    gText(date, opts) { return date.toLocaleDateString(undefined, { timeZone: 'UTC', ...(opts || { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) }); },
    hText(h) { return `${h.d} ${HIJRI_MONTHS[h.m - 1]} ${h.y} AH`; },
    get todayText() { return this.today ? this.hText(this.today.h) : ''; },
    get viewTitle() { return `${HIJRI_MONTHS[this.view.m - 1]} ${this.view.y} AH`; },
    get viewRange() {
      const c = this.cells.filter((x) => x);
      if (!c.length) return '';
      const o = { month: 'long', year: 'numeric' };
      const a = this.gText(c[0].g, o), b = this.gText(c[c.length - 1].g, o);
      return a === b ? a : `${a} – ${b}`;
    },
    shift(n) {
      let m = this.view.m + n, y = this.view.y;
      if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; }
      this.view = { y, m }; this.build();
    },
    goToday() { this.view = { y: this.today.h.y, m: this.today.h.m }; this.build(); },
    build() {
      const { y, m } = this.view;
      const first = Hijri.fromHijri(y, m, 1);
      if (!first) { this.cells = []; return; }
      const len = Hijri.monthLength(y, m);
      const cells = Array(first.getUTCDay()).fill(null);
      for (let d = 1; d <= len; d++) {
        const g = new Date(first.getTime() + (d - 1) * Hijri.DAY);
        const ev = HIJRI_EVENTS.find((e) => e.m === m && e.d === d);
        cells.push({ d, g, gd: g.getUTCDate(), today: this.today && g.getTime() === this.today.g.getTime(), event: ev ? ev.name : '' });
      }
      this.cells = cells;
    },
    buildEvents() {
      const list = [];
      [this.today.h.y, this.today.h.y + 1].forEach((y) => HIJRI_EVENTS.forEach((e) => {
        const g = Hijri.fromHijri(y, e.m, e.d);
        if (g && g >= this.today.g) list.push({ name: e.name, g, days: Math.round((g - this.today.g) / Hijri.DAY), h: `${e.d} ${HIJRI_MONTHS[e.m - 1]} ${y}` });
      }));
      this.events = list.sort((a, b) => a.g - b.g).slice(0, 8);
    },
    convertG() {
      const p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(this.gInput || '');
      if (!p) { this.gResult = ''; return; }
      const g = Hijri.utcNoon(+p[1], +p[2], +p[3]);
      if (g.getUTCFullYear() < 1900 || g.getUTCFullYear() > 2076) { this.gResult = 'Please choose a date between 1900 and 2076.'; return; }
      this.gResult = this.hText(Hijri.toHijri(g));
    },
    get hDays() { const y = parseInt(this.hY, 10); return y ? Hijri.monthLength(y, +this.hM) : 30; },
    convertH() {
      const y = parseInt(this.hY, 10);
      if (!y || y < 1318 || y > 1500) { this.hResult = 'Please enter a year between 1318 and 1500 AH.'; return; }
      if (+this.hD > this.hDays) this.hD = this.hDays;
      const g = Hijri.fromHijri(y, +this.hM, +this.hD);
      this.hResult = g ? this.gText(g) : 'That date does not exist in this calendar.';
    },
  }));
});
