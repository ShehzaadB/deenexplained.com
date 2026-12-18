/* =========================================================
   DeenExplained — site scripts (no build step, no Node)
   ========================================================= */

/* ---------- AdSense configuration ----------
   Publisher ID ca-pub-6864162159215022 is also set in every page's <head>
   and in /ads.txt — keep all three in sync if it ever changes.
   Optionally create ad units in AdSense and put their slot IDs below.
      If you only use Auto ads, you can leave the slot IDs as they are. */
const DE_CONFIG = {
  adsenseClient: 'ca-pub-6864162159215022',
  adSlots: {
    leaderboard: '0000000000',
    inarticle: '0000000000',
    sidebar: '0000000000',
  },
};

const adsenseConfigured = () => !/X{6,}/.test(DE_CONFIG.adsenseClient);

/* ---------- Theme (light / dark) ---------- */
function setTheme(mode) {
  const root = document.documentElement;
  root.classList.toggle('dark', mode === 'dark');
  try { localStorage.setItem('de-theme', mode); } catch (e) {}
}
function toggleTheme() {
  setTheme(document.documentElement.classList.contains('dark') ? 'light' : 'dark');
}

/* ---------- Content data ---------- */
const VERSES = [
  { ar: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا', en: 'Indeed, with hardship comes ease.', ref: 'Qur’an 94:6' },
  { ar: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا', en: 'Allah does not burden a soul beyond what it can bear.', ref: 'Qur’an 2:286' },
  { ar: 'فَاذْكُرُونِي أَذْكُرْكُمْ', en: 'So remember Me; I will remember you.', ref: 'Qur’an 2:152' },
  { ar: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ', en: 'Verily, in the remembrance of Allah do hearts find rest.', ref: 'Qur’an 13:28' },
  { ar: 'وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ', en: 'And whoever relies upon Allah, He is sufficient for him.', ref: 'Qur’an 65:3' },
  { ar: 'وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ', en: 'And when My servants ask you about Me, indeed I am near.', ref: 'Qur’an 2:186' },
  { ar: 'لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ', en: 'Do not despair of the mercy of Allah.', ref: 'Qur’an 39:53' },
];

const HADITH = [
  { en: 'Actions are judged by intentions, and every person will have what they intended.', ref: 'Sahih al-Bukhari 1, Sahih Muslim 1907' },
  { en: 'The best of you are those who learn the Qur’an and teach it.', ref: 'Sahih al-Bukhari 5027' },
  { en: 'None of you truly believes until he loves for his brother what he loves for himself.', ref: 'Sahih al-Bukhari 13, Sahih Muslim 45' },
  { en: 'The strong person is not the one who overpowers others, but the one who controls himself when angry.', ref: 'Sahih al-Bukhari 6114, Sahih Muslim 2609' },
  { en: 'Your smiling in the face of your brother is charity.', ref: 'Jami‘ at-Tirmidhi 1956' },
  { en: 'Make things easy and do not make them difficult; give glad tidings and do not drive people away.', ref: 'Sahih al-Bukhari 69' },
  { en: 'Purity is half of faith.', ref: 'Sahih Muslim 223' },
];

const dayOfYear = () => {
  const now = new Date();
  return Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
};

function hijriDate() {
  try {
    return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric', month: 'long', year: 'numeric',
    }).format(new Date());
  } catch (e) { return ''; }
}

/* ---------- Alpine components ---------- */
document.addEventListener('alpine:init', () => {
  Alpine.data('daily', () => ({
    verse: VERSES[dayOfYear() % VERSES.length],
    hadith: HADITH[dayOfYear() % HADITH.length],
    hijri: hijriDate(),
    gregorian: new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
  }));

  /* Prayer times via the free Aladhan API (requests go straight from the
     visitor's browser; nothing is stored by this site). */
  Alpine.data('prayerTimes', () => ({
    city: '',
    loading: false,
    error: '',
    place: '',
    times: null,
    next: '',
    names: ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'],
    icons: { Fajr: 'fa-cloud-moon', Sunrise: 'fa-sun', Dhuhr: 'fa-sun', Asr: 'fa-cloud-sun', Maghrib: 'fa-moon', Isha: 'fa-star-and-crescent' },
    async load(url, label) {
      this.loading = true; this.error = '';
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error();
        const json = await res.json();
        if (json.code !== 200) throw new Error();
        this.times = json.data.timings;
        this.place = label || json.data.meta.timezone.replace(/_/g, ' ');
        this.computeNext();
      } catch (e) {
        this.error = 'Could not load prayer times. Please check the city name and try again.';
      } finally { this.loading = false; }
    },
    useLocation() {
      if (!navigator.geolocation) { this.error = 'Geolocation is not supported by your browser.'; return; }
      this.loading = true; this.error = '';
      navigator.geolocation.getCurrentPosition(
        (p) => this.load(`https://api.aladhan.com/v1/timings?latitude=${p.coords.latitude}&longitude=${p.coords.longitude}&method=2`),
        () => { this.loading = false; this.error = 'Location permission was denied. Try searching by city instead.'; },
        { timeout: 10000 }
      );
    },
    search() {
      const c = this.city.trim();
      if (!c) return;
      this.load(`https://api.aladhan.com/v1/timingsByAddress?address=${encodeURIComponent(c)}&method=2`, c);
    },
    computeNext() {
      const now = new Date();
      const mins = now.getHours() * 60 + now.getMinutes();
      const order = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
      const found = order.find((n) => {
        const [h, m] = this.times[n].split(':').map(Number);
        return h * 60 + m > mins;
      });
      this.next = found || 'Fajr';
    },
    fmt(t) {
      if (!t) return '';
      const [h, m] = t.split(' ')[0].split(':').map(Number);
      const ampm = h >= 12 ? 'PM' : 'AM';
      return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${ampm}`;
    },
  }));

  /* Article library: search + category filter */
  Alpine.data('library', () => ({
    q: new URLSearchParams(location.search).get('q') || '',
    cat:new URLSearchParams(location.search).get('category') || 'all',
    matches(el) {
      const text = (el.dataset.title + ' ' + el.dataset.tags).toLowerCase();
      const okQ = !this.q || text.includes(this.q.toLowerCase().trim());
      const okC = this.cat === 'all' || el.dataset.category === this.cat;
      return okQ && okC;
    },
    get count() {
      return [...document.querySelectorAll('[data-article]')].filter((el) => this.matches(el)).length;
    },
  }));

  /* Cookie notice */
  Alpine.data('cookieNotice', () => ({
    show: false,
    init() {
      try { this.show = !localStorage.getItem('de-cookie-ack'); } catch (e) {}
    },
    accept() {
      try { localStorage.setItem('de-cookie-ack', new Date().toISOString()); } catch (e) {}
      this.show = false;
    },
  }));

  /* Share / copy link */
  Alpine.data('share', () => ({
    copied: false,
    url: location.href,
    title: document.title,
    copy() {
      navigator.clipboard?.writeText(this.url).then(() => {
        this.copied = true; setTimeout(() => (this.copied = false), 2000);
      });
    },
    async native() {
      if (navigator.share) { try { await navigator.share({ title: this.title, url: this.url }); } catch (e) {} }
      else this.copy();
    },
  }));
});

/* ---------- AdSense slots ---------- */
function initAds() {
  const slots = document.querySelectorAll('.ad-slot');
  if (!adsenseConfigured()) {
    slots.forEach((s) => s.classList.add('ad-placeholder'));
    return;
  }
  slots.forEach((slot) => {
    const ins = slot.querySelector('ins.adsbygoogle');
    if (!ins) return;
    const type = slot.dataset.adType || 'leaderboard';
    ins.setAttribute('data-ad-client', DE_CONFIG.adsenseClient);
    if (DE_CONFIG.adSlots[type] && !/^0+$/.test(DE_CONFIG.adSlots[type])) {
      ins.setAttribute('data-ad-slot', DE_CONFIG.adSlots[type]);
      slot.classList.add('ad-on');
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
    } else {
      // No manual slot ID: hide the reserved box and let Auto ads place ads.
      slot.style.display = 'none';
    }
  });
}

/* ---------- Table of contents scroll-spy ---------- */
function initToc() {
  const links = [...document.querySelectorAll('.toc a[href^="#"]')];
  if (!links.length || !('IntersectionObserver' in window)) return;
  const map = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        links.forEach((l) => l.classList.remove('active'));
        map.get(e.target.id)?.classList.add('active');
      }
    });
  }, { rootMargin: '-20% 0px -70% 0px' });
  map.forEach((_, id) => { const el = document.getElementById(id); if (el) io.observe(el); });
}

/* ---------- Reading progress bar ---------- */
function initProgress() {
  const bar = document.getElementById('read-progress');
  if (!bar) return;
  const update = () => {
    const h = document.documentElement;
    const pct = (h.scrollTop / (h.scrollHeight - h.clientHeight)) * 100;
    bar.style.width = `${Math.min(100, Math.max(0, pct))}%`;
  };
  document.addEventListener('scroll', update, { passive: true });
  update();
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-year]').forEach((el) => { const y = new Date().getFullYear(); if (y > Number(el.textContent)) el.textContent = y; });
  initAds();
  initToc();
  initProgress();
  if (window.AOS) AOS.init({ once: true, duration: 600, easing: 'ease-out-cubic', offset: 40 });
});
