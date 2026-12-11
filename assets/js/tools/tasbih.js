/* =========================================================
   DeenExplained — Tasbih counter
   Taps are handled on pointerdown (no 300 ms click delay) and the
   daily total is written to localStorage at most every 500 ms.
   ========================================================= */
(function () {
  const P = {
    subhan: { ar: 'سُبْحَانَ ٱللَّٰهِ', tr: 'Subḥān Allāh', en: 'Glory be to Allah' },
    hamd: { ar: 'ٱلْحَمْدُ لِلَّٰهِ', tr: 'Al-ḥamdu lillāh', en: 'All praise is for Allah' },
    akbar: { ar: 'ٱللَّٰهُ أَكْبَرُ', tr: 'Allāhu akbar', en: 'Allah is the Greatest' },
    tahlil: { ar: 'لَا إِلَٰهَ إِلَّا ٱللَّٰهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ ٱلْمُلْكُ وَلَهُ ٱلْحَمْدُ، وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ',
      tr: 'Lā ilāha illā Allāhu waḥdahu lā sharīka lah, lahu al-mulku wa lahu al-ḥamd, wa huwa ‘alā kulli shay’in qadīr',
      en: 'There is no god but Allah alone, without partner. His is the dominion and His is the praise, and He has power over all things.' },
    bihamdihi: { ar: 'سُبْحَانَ ٱللَّٰهِ وَبِحَمْدِهِ', tr: 'Subḥān Allāhi wa bi-ḥamdih', en: 'Glory be to Allah and praise be to Him' },
    istighfar: { ar: 'أَسْتَغْفِرُ ٱللَّٰهَ', tr: 'Astaghfiru Allāh', en: 'I seek Allah’s forgiveness' },
    hawqala: { ar: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِٱللَّٰهِ', tr: 'Lā ḥawla wa lā quwwata illā billāh', en: 'There is no power and no strength except with Allah' },
  };
  const PRESETS = [
    { id: 'after-prayer', label: 'After prayer (33 · 33 · 33 + 1)', src: 'Sahih Muslim 597',
      steps: [{ ...P.subhan, target: 33 }, { ...P.hamd, target: 33 }, { ...P.akbar, target: 33 }, { ...P.tahlil, target: 1 }] },
    { id: 'bihamdihi', label: 'Subḥān Allāhi wa bi-ḥamdih × 100', src: 'Sahih al-Bukhari 6405', steps: [{ ...P.bihamdihi, target: 100 }] },
    { id: 'istighfar', label: 'Astaghfiru Allāh × 100', src: 'Sahih al-Bukhari 6307', steps: [{ ...P.istighfar, target: 100 }] },
    { id: 'hawqala', label: 'Lā ḥawla wa lā quwwata illā billāh × 33', src: 'Sahih al-Bukhari 4205', steps: [{ ...P.hawqala, target: 33 }] },
    { id: 'free', label: 'Free count (no target)', src: '', steps: [{ ar: '', tr: 'Your own dhikr', en: 'Count anything, with no target', target: 0 }] },
  ];
  const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

  document.addEventListener('alpine:init', () => {
    Alpine.data('tasbih', () => ({
      presets: PRESETS, presetId: 'after-prayer', step: 0, count: 0, rounds: 0, done: false,
      today: 0, vibrate: true, _saveT: 0,

      init() {
        try {
          const s = JSON.parse(localStorage.getItem('de-tasbih') || 'null');
          if (s && s.day === todayKey()) this.today = s.total || 0;
          if (s && s.vibrate === false) this.vibrate = false;
        } catch (e) {}
      },
      get preset() { return PRESETS.find((p) => p.id === this.presetId); },
      get cur() { return this.preset.steps[this.step]; },
      get progress() { return this.cur.target ? Math.min(100, (this.count / this.cur.target) * 100) : 0; },
      choose(id) { this.presetId = id; this.resetCount(); },
      buzz(ms) { if (this.vibrate && navigator.vibrate) navigator.vibrate(ms); },
      tap() {
        if (this.done) { this.resetCount(); }
        this.count++; this.today++;
        const t = this.cur.target;
        if (t && this.count >= t) {
          if (this.step < this.preset.steps.length - 1) { this.buzz([40, 60, 40]); this.step++; this.count = 0; }
          else if (this.preset.steps.length > 1) { this.buzz([40, 60, 40, 60, 40]); this.done = true; }
          else { this.buzz([40, 60, 40]); this.rounds++; this.count = 0; }
        } else this.buzz(8);
        this.save();
      },
      undo() {
        if (this.count > 0) { this.count--; this.today = Math.max(0, this.today - 1); this.save(); }
      },
      resetCount() { this.step = 0; this.count = 0; this.rounds = 0; this.done = false; },
      toggleVibrate() { this.vibrate = !this.vibrate; this.save(); },
      save() {
        clearTimeout(this._saveT);
        this._saveT = setTimeout(() => {
          try { localStorage.setItem('de-tasbih', JSON.stringify({ day: todayKey(), total: this.today, vibrate: this.vibrate })); } catch (e) {}
        }, 500);
      },
    }));
  });
})();
