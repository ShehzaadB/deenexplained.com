/* =========================================================
   DeenExplained — Qibla finder
   Great-circle bearing from the visitor to the Ka‘bah, worked out
   in the browser. City search uses the Aladhan API (already used for
   prayer times). Compass rotation is applied with requestAnimationFrame
   and a direct CSS transform, so sensor events never trigger re-renders.
   ========================================================= */
(function () {
  const KAABA = { lat: 21.422487, lon: 39.826206 };
  const rad = (d) => (d * Math.PI) / 180;
  const deg = (r) => (r * 180) / Math.PI;
  const POINTS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];

  function qiblaBearing(lat, lon) {
    const p1 = rad(lat), p2 = rad(KAABA.lat), dl = rad(KAABA.lon - lon);
    const y = Math.sin(dl) * Math.cos(p2);
    const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
    return (deg(Math.atan2(y, x)) + 360) % 360;
  }
  function distanceKm(lat, lon) {
    const dp = rad(KAABA.lat - lat), dl = rad(KAABA.lon - lon);
    const a = Math.sin(dp / 2) ** 2 + Math.cos(rad(lat)) * Math.cos(rad(KAABA.lat)) * Math.sin(dl / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.sqrt(a));
  }
  const angleDiff = (a, b) => ((b - a + 540) % 360) - 180;

  document.addEventListener('alpine:init', () => {
    Alpine.data('qibla', () => ({
      city: '', loading: false, error: '', place: '', coords: '',
      bearing: null, distance: null, point: '',
      compassState: 'off', // off | waiting | on | unsupported | denied
      aligned: false,
      // Phones and tablets have a compass; laptops and desktops normally do not.
      hasCompass: window.matchMedia && matchMedia('(pointer: coarse)').matches && 'DeviceOrientationEvent' in window,
      _target: null, _shown: 0, _raf: 0, _lastBuzz: 0,

      get bearingText() { return this.bearing === null ? '' : `${this.bearing.toFixed(1)}°`; },
      get distanceText() {
        if (this.distance === null) return '';
        const km = Math.round(this.distance);
        return `${km.toLocaleString()} km (${Math.round(km * 0.621371).toLocaleString()} miles)`;
      },

      setPosition(lat, lon, label) {
        this.bearing = qiblaBearing(lat, lon);
        this.distance = distanceKm(lat, lon);
        this.point = POINTS[Math.round(this.bearing / 22.5) % 16];
        this.place = label;
        this.coords = `${lat.toFixed(3)}°, ${lon.toFixed(3)}°`;
        this.error = '';
        this.$nextTick(() => this.render(true));
      },
      useLocation() {
        if (!navigator.geolocation) { this.error = 'Location is not supported by your browser. Search by city instead.'; return; }
        this.loading = true; this.error = '';
        navigator.geolocation.getCurrentPosition(
          (p) => { this.loading = false; this.setPosition(p.coords.latitude, p.coords.longitude, 'Your location'); },
          (err) => {
            this.loading = false;
            if (err && err.code === 1) {
              this.error = 'Location access is blocked. Allow it in your browser’s site settings (and, on a computer, in your system’s location settings), or search by city instead.';
            } else if (err && err.code === 3) {
              this.error = 'Finding your location took too long. This often happens on computers. Search by city instead.';
            } else {
              this.error = 'Your location could not be found. On a computer, check that location services are turned on, or search by city instead.';
            }
          },
          { enableHighAccuracy: false, timeout: 20000, maximumAge: 600000 }
        );
      },
      async search() {
        const c = this.city.trim();
        if (!c) return;
        this.loading = true; this.error = '';
        try {
          const res = await fetch(`https://api.aladhan.com/v1/timingsByAddress?address=${encodeURIComponent(c)}&method=2`);
          const json = await res.json();
          const m = json && json.data && json.data.meta;
          if (!res.ok || json.code !== 200 || !m || m.latitude === undefined) throw new Error();
          this.setPosition(Number(m.latitude), Number(m.longitude), c);
        } catch (e) {
          this.error = 'Could not find that place. Check the spelling, or add the country (for example “Leeds, UK”).';
        } finally { this.loading = false; }
      },

      /* ---- live compass (phones and tablets) ---- */
      async startCompass() {
        const DOE = window.DeviceOrientationEvent;
        if (!DOE) { this.compassState = 'unsupported'; return; }
        try {
          if (typeof DOE.requestPermission === 'function') {
            const r = await DOE.requestPermission(); // iOS asks the visitor
            if (r !== 'granted') { this.compassState = 'denied'; return; }
          }
        } catch (e) { this.compassState = 'denied'; return; }
        this.compassState = 'waiting';
        const onEvent = (e) => {
          let h = null;
          if (typeof e.webkitCompassHeading === 'number') h = e.webkitCompassHeading; // iOS
          else if (e.absolute && typeof e.alpha === 'number') h = 360 - e.alpha;      // Android
          if (h === null) { if (e.alpha === null) this.compassState = 'unsupported'; return; } // event with no sensor data
          const screenAngle = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
          this._target = (h + screenAngle + 360) % 360;
          if (this.compassState !== 'on') { this.compassState = 'on'; this.loop(); }
        };
        if ('ondeviceorientationabsolute' in window) window.addEventListener('deviceorientationabsolute', onEvent);
        else window.addEventListener('deviceorientation', onEvent);
        setTimeout(() => { if (this.compassState === 'waiting') this.compassState = 'unsupported'; }, 3000);
      },
      loop() {
        cancelAnimationFrame(this._raf);
        const step = () => {
          if (this._target !== null) {
            this._shown = (this._shown + angleDiff(this._shown, this._target) * 0.2 + 360) % 360; // smoothing
            this.render(false);
          }
          this._raf = requestAnimationFrame(step);
        };
        this._raf = requestAnimationFrame(step);
        document.addEventListener('visibilitychange', () => {
          if (document.hidden) cancelAnimationFrame(this._raf); else if (this.compassState === 'on') this.loop();
        }, { once: true });
      },
      render(force) {
        const dial = this.$refs.dial, arrow = this.$refs.arrow;
        if (!dial || !arrow || this.bearing === null) return;
        const heading = this.compassState === 'on' ? this._shown : 0;
        dial.style.transform = `rotate(${-heading}deg)`;
        arrow.style.transform = `rotate(${this.bearing - heading}deg)`;
        if (this.compassState === 'on') {
          const ok = Math.abs(angleDiff(heading, this.bearing)) < 5;
          if (ok !== this.aligned) {
            this.aligned = ok;
            const now = Date.now();
            if (ok && now - this._lastBuzz > 1500) { navigator.vibrate && navigator.vibrate(40); this._lastBuzz = now; }
          }
        } else if (force) this.aligned = false;
      },
    }));
  });
})();
