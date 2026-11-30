/* =========================================================
   DeenExplained — Daily Quiz
   Everyone gets the same 10 questions on the same (local) date.
   Questions cycle through the whole bank before any repeats,
   then the bank is reshuffled for the next cycle.
   ========================================================= */
(function () {
  const PER_DAY = 10;
  const LETTERS = ['A', 'B', 'C', 'D'];

  // Small deterministic PRNG so every visitor gets the same quiz each day.
  function mulberry32(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, seed) {
    const a = arr.slice(), rnd = mulberry32(seed);
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function dayNumber(d = new Date()) {
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  }

  function questionsFor(day) {
    const n = QUIZ_BANK.length;
    const daysPerCycle = Math.max(1, Math.floor(n / PER_DAY));
    const cycle = Math.floor(day / daysPerCycle);
    const pos = day % daysPerCycle;
    const order = shuffle([...Array(n).keys()], 7919 * (cycle + 1));
    return order.slice(pos * PER_DAY, pos * PER_DAY + PER_DAY).map((qi, k) => {
      const item = QUIZ_BANK[qi];
      const opts = shuffle(item.o.map((text, idx) => ({ text, correct: idx === 0 })), day * 131 + k * 17 + qi);
      return { ...item, options: opts, answer: opts.findIndex((x) => x.correct) };
    });
  }

  document.addEventListener('alpine:init', () => {
    Alpine.data('dailyQuiz', () => ({
      day: dayNumber(),
      questions: [],
      answers: [],
      i: 0,
      done: false,
      started: false,
      streak: 0,
      countdown: '',
      copied: false,
      letters: LETTERS,
      dateLabel: new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),

      init() {
        this.questions = questionsFor(this.day);
        this.answers = Array(this.questions.length).fill(null);
        try {
          const saved = JSON.parse(localStorage.getItem('de-quiz-' + this.day) || 'null');
          if (saved && Array.isArray(saved.answers) && saved.answers.length === this.questions.length) {
            this.answers = saved.answers;
            this.done = !!saved.done;
            this.started = this.answers.some((a) => a !== null);
            const firstOpen = this.answers.findIndex((a) => a === null);
            this.i = firstOpen === -1 ? this.questions.length - 1 : firstOpen;
          }
          const s = JSON.parse(localStorage.getItem('de-quiz-streak') || 'null');
          if (s && (s.last === this.day || s.last === this.day - 1)) this.streak = s.count;
          // tidy up old days
          Object.keys(localStorage).forEach((k) => {
            const m = k.match(/^de-quiz-(\d+)$/);
            if (m && +m[1] < this.day - 7) localStorage.removeItem(k);
          });
        } catch (e) {}
        this.tick();
        setInterval(() => this.tick(), 1000);
      },

      get q() { return this.questions[this.i]; },
      get answered() { return this.answers[this.i] !== null; },
      get score() { return this.answers.filter((a, k) => a === this.questions[k].answer).length; },
      get progress() { return ((this.answers.filter((a) => a !== null).length) / this.questions.length) * 100; },
      get isLast() { return this.i === this.questions.length - 1; },
      get verdict() {
        const s = this.score;
        if (s === 10) return { title: 'MashaAllah, a perfect score!', text: 'Outstanding. Come back tomorrow to keep your streak alive.' };
        if (s >= 8) return { title: 'Excellent work!', text: 'You clearly know your deen well. Review the ones you missed below.' };
        if (s >= 5) return { title: 'Well done!', text: 'A solid result. Every question is a chance to learn something new.' };
        return { title: 'Keep learning!', text: '“Whoever takes a path seeking knowledge, Allah makes easy for him a path to Paradise.” (Sahih Muslim 2699)' };
      },

      choose(idx) {
        if (this.answered || this.done) return;
        this.answers[this.i] = idx;
        this.started = true;
        this.save();
      },
      next() {
        if (!this.answered) return;
        if (this.isLast) return this.finish();
        this.i++;
        this.$nextTick(() => document.getElementById('quiz-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
      },
      prev() { if (this.i > 0) this.i--; },
      finish() {
        this.done = true;
        try {
          const s = JSON.parse(localStorage.getItem('de-quiz-streak') || 'null');
          let count = 1;
          if (s && s.last === this.day) count = s.count;
          else if (s && s.last === this.day - 1) count = s.count + 1;
          this.streak = count;
          localStorage.setItem('de-quiz-streak', JSON.stringify({ last: this.day, count }));
        } catch (e) {}
        this.save();
        this.$nextTick(() => document.getElementById('quiz-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
      },
      save() {
        try { localStorage.setItem('de-quiz-' + this.day, JSON.stringify({ answers: this.answers, done: this.done })); } catch (e) {}
      },

      optionClass(k, idx) {
        const chosen = this.answers[k];
        if (chosen === null) return 'quiz-option-idle';
        if (idx === this.questions[k].answer) return 'quiz-option-correct';
        if (idx === chosen) return 'quiz-option-wrong';
        return 'quiz-option-dim';
      },

      tick() {
        if (dayNumber() !== this.day) { location.reload(); return; }
        const now = new Date();
        const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
        const s = Math.max(0, Math.floor((midnight - now) / 1000));
        const p = (n) => String(n).padStart(2, '0');
        this.countdown = `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
      },

      shareText() {
        const marks = this.answers.map((a, k) => (a === this.questions[k].answer ? '🟩' : '🟥')).join('');
        return `DeenExplained Daily Quiz, ${this.dateLabel}\nI scored ${this.score}/10 🌙\n${marks}\n${location.origin + location.pathname}`;
      },
      async share() {
        const text = this.shareText();
        if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { return; } }
        navigator.clipboard?.writeText(text).then(() => { this.copied = true; setTimeout(() => (this.copied = false), 2000); });
      },
    }));
  });
})();
