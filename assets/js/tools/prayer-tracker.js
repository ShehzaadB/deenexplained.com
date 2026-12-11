/* =========================================================
   DeenExplained — Prayer tracker
   Stored only in this browser (localStorage key "de-prayer-log").
   Each prayer: 0 = not marked, 1 = prayed on time, 2 = made up later.
   ========================================================= */
(function () {
  const PRAYERS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
  const KEY = 'de-prayer-log';
  const keyOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const daysAgo = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return d; };

  document.addEventListener('alpine:init', () => {
    Alpine.data('prayerTracker', () => ({
      prayers: PRAYERS, log: {}, confirmClear: false,

      init() {
        try { this.log = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { this.log = {}; }
        // keep about a year of history
        const cutoff = keyOf(daysAgo(400));
        Object.keys(this.log).forEach((k) => { if (k < cutoff) delete this.log[k]; });
      },
      get todayKey() { return keyOf(daysAgo(0)); },
      get week() {
        return [...Array(7).keys()].reverse().map((i) => {
          const d = daysAgo(i);
          return { key: keyOf(d), label: i === 0 ? 'Today' : i === 1 ? 'Yesterday' : d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' }) };
        });
      },
      state(day, p) { return (this.log[day] && this.log[day][p]) || 0; },
      cycle(day, p) {
        const next = (this.state(day, p) + 1) % 3;
        const entry = { ...(this.log[day] || {}) };
        if (next) entry[p] = next; else delete entry[p];
        const log = { ...this.log };
        if (Object.keys(entry).length) log[day] = entry; else delete log[day];
        this.log = log;
        try { localStorage.setItem(KEY, JSON.stringify(this.log)); } catch (e) {}
        if (navigator.vibrate) navigator.vibrate(8);
      },
      label(s) { return ['Not marked', 'Prayed on time', 'Made up later'][s]; },
      countDay(day) { return PRAYERS.filter((p) => this.state(day, p) > 0).length; },
      get weekTotal() { return this.week.reduce((n, d) => n + this.countDay(d.key), 0); },
      get onTimeWeek() { return this.week.reduce((n, d) => n + PRAYERS.filter((p) => this.state(d.key, p) === 1).length, 0); },
      get streak() {
        // consecutive complete days, counting back from today (or yesterday if today is not finished yet)
        let n = 0, i = this.countDay(this.todayKey) === 5 ? 0 : 1;
        while (i < 400 && this.countDay(keyOf(daysAgo(i))) === 5) { n++; i++; }
        return n;
      },
      get monthTotal() {
        let n = 0; for (let i = 0; i < 30; i++) n += this.countDay(keyOf(daysAgo(i))); return n;
      },
      clearAll() {
        this.log = {}; this.confirmClear = false;
        try { localStorage.removeItem(KEY); } catch (e) {}
      },
    }));
  });
})();
