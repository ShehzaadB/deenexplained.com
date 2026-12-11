/* =========================================================
   DeenExplained — Surah memorisation helper
   Text comes from surah-data.js (Tanzil, Uthmani script). Progress is
   stored only in this browser (localStorage key "de-memorise").
   ========================================================= */
(function () {
  const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
  const arNum = (n) => String(n).replace(/\d/g, (d) => AR_DIGITS[d]);
  const firstWord = (t) => t.split(/\s+/)[0];

  document.addEventListener('alpine:init', () => {
    Alpine.data('memorise', () => ({
      surahs: SURAHS, id: '1', mode: 'read', revealed: {}, done: {}, size: 2,
      modes: [
        { id: 'read', label: 'Read', hint: 'All verses shown. Read along and repeat.' },
        { id: 'hint', label: 'First word', hint: 'Only the first word of each verse is shown. Recite the rest, then tap to check.' },
        { id: 'alternate', label: 'Every other verse', hint: 'Every second verse is hidden. Recite it, then tap to check.' },
        { id: 'hide', label: 'Test me', hint: 'Every verse is hidden. Recite from memory, then tap each verse to check.' },
      ],

      init() {
        try {
          const s = JSON.parse(localStorage.getItem('de-memorise') || 'null');
          if (s) { this.done = s.done || {}; this.size = s.size || 2; if (SURAHS.some((x) => x.id === s.last)) this.id = s.last; }
        } catch (e) {}
      },
      get surah() { return SURAHS.find((s) => s.id === this.id); },
      get modeHint() { return this.modes.find((m) => m.id === this.mode).hint; },
      get doneCount() { return SURAHS.filter((s) => this.done[s.id]).length; },
      arNum,
      hidden(i) {
        if (this.revealed[i]) return false;
        if (this.mode === 'hide' || this.mode === 'hint') return true;
        if (this.mode === 'alternate') return i % 2 === 1;
        return false;
      },
      shown(i, text) { return this.hidden(i) && this.mode === 'hint' ? firstWord(text) + ' …' : text; },
      select(id) { this.id = id; this.revealed = {}; this.save(); },
      setMode(m) { this.mode = m; this.revealed = {}; },
      toggle(i) { if (this.mode !== 'read') this.revealed = { ...this.revealed, [i]: !this.revealed[i] }; },
      revealAll() { const r = {}; this.surah.ayahs.forEach((_, i) => (r[i] = true)); this.revealed = r; },
      hideAll() { this.revealed = {}; },
      toggleDone() { this.done = { ...this.done, [this.id]: !this.done[this.id] }; this.save(); },
      zoom(d) { this.size = Math.min(4, Math.max(1, this.size + d)); this.save(); },
      save() { try { localStorage.setItem('de-memorise', JSON.stringify({ done: this.done, size: this.size, last: this.id })); } catch (e) {} },
    }));
  });
})();
