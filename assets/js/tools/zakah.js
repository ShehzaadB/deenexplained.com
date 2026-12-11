/* =========================================================
   DeenExplained — Zakah calculator
   Everything is calculated in the browser. Nothing typed here is
   saved or sent anywhere.
   ========================================================= */
(function () {
  const WEIGHTS = {
    standard: { gold: 85, silver: 595, label: '85 g gold / 595 g silver' },
    traditional: { gold: 87.48, silver: 612.36, label: '87.48 g gold / 612.36 g silver' },
  };
  const num = (v) => { const n = parseFloat(String(v).replace(/,/g, '')); return Number.isFinite(n) && n > 0 ? n : 0; };

  document.addEventListener('alpine:init', () => {
    Alpine.data('zakah', () => ({
      currency: '',
      goldPrice: '', silverPrice: '',
      basis: 'silver', weights: 'standard', includeJewellery: false,
      cash: '', bank: '', goldGrams: '', silverGrams: '', jewelleryGrams: '',
      stock: '', investments: '', owed: '', debts: '',
      weightsInfo: WEIGHTS,

      money(n) {
        const s = n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        return this.currency.trim() ? `${this.currency.trim()} ${s}` : s;
      },
      get w() { return WEIGHTS[this.weights]; },
      get nisabPriceMissing() { return this.basis === 'gold' ? !num(this.goldPrice) : !num(this.silverPrice); },
      get nisab() { return this.basis === 'gold' ? this.w.gold * num(this.goldPrice) : this.w.silver * num(this.silverPrice); },
      get metalPriceMissing() {
        return (num(this.goldGrams) || (this.includeJewellery && num(this.jewelleryGrams))) && !num(this.goldPrice)
          || (num(this.silverGrams) && !num(this.silverPrice));
      },
      get assets() {
        return num(this.cash) + num(this.bank) + num(this.stock) + num(this.investments) + num(this.owed)
          + num(this.goldGrams) * num(this.goldPrice) + num(this.silverGrams) * num(this.silverPrice)
          + (this.includeJewellery ? num(this.jewelleryGrams) * num(this.goldPrice) : 0);
      },
      get net() { return Math.max(0, this.assets - num(this.debts)); },
      get due() { return !this.nisabPriceMissing && this.net >= this.nisab && this.net > 0; },
      get zakah() { return this.due ? this.net * 0.025 : 0; },
      reset() {
        ['cash', 'bank', 'goldGrams', 'silverGrams', 'jewelleryGrams', 'stock', 'investments', 'owed', 'debts'].forEach((k) => (this[k] = ''));
      },
    }));
  });
})();
