import { buildColor, hslToHex, isValidHex } from '@lib/color/convert';

export function initStore(Alpine: any) {
  Alpine.store('picker', {
    hex: '#7C6FFF',
    hue: 250,
    sat: 100,
    lum: 71,
    alpha: 1,
    activeFormat: 'hex',
    history: [],
    fullColor: null,

    init() {
      const savedHistory = localStorage.getItem('cp-history');
      if (savedHistory) {
        try {
          this.history = JSON.parse(savedHistory);
        } catch (e) {
          this.history = [];
        }
      }
      this.fullColor = buildColor(this.hex);
      this.updateAccentColor();
    },

    setFromHSL(h: number, s: number, l: number) {
      this.hue = h;
      this.sat = s;
      this.lum = l;
      this.hex = hslToHex(h, s, l);
      this.fullColor = buildColor(this.hex);
      this.updateAccentColor();
    },

    setFromHex(newHex: string) {
      if (!isValidHex(newHex)) return;
      
      this.hex = newHex;
      this.fullColor = buildColor(newHex);
      
      this.hue = this.fullColor.hsl.h;
      this.sat = this.fullColor.hsl.s;
      this.lum = this.fullColor.hsl.l;
      
      this.updateAccentColor();
    },

    updateAccentColor() {
      document.documentElement.style.setProperty('--accent', this.hex);
    },

    addToHistory() {
      const current = this.hex;
      // Eliminamos el color si ya existe para ponerlo al principio
      this.history = this.history.filter((h: string) => h !== current);
      this.history.unshift(current);
      
      // Mantenemos un máximo de 20 elementos
      if (this.history.length > 20) {
        this.history.pop();
      }
      
      localStorage.setItem('cp-history', JSON.stringify(this.history));
    },

    async copyToClipboard() {
      try {
        await navigator.clipboard.writeText(this.hex);
      } catch (err) {
        console.error('Error al copiar al portapapeles:', err);
      }
    }
  });
}
