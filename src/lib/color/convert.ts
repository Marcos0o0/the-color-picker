/**
 * convert.ts — Bridge central de conversión de color.
 *
 * Toda la matemática de conversión entre espacios de color se delega
 * a la librería `culori`. Este archivo expone únicamente la API pública
 * del proyecto, normalizando los valores de salida a los rangos que
 * usamos en la UI:
 *
 *   RGB  → r, g, b en [0, 255]
 *   HSL  → h en [0, 360], s y l en [0, 100]
 *   HSV  → h en [0, 360], s y v en [0, 100]
 *   OKLCH → l en [0, 1], c en [0, 0.4], h en [0, 360]
 *
 * Todos los valores se redondean a 2 decimales.
 */

import { converter, formatHex, parse } from 'culori';
import type { RGB, HSL, HSV, OKLCH, Color } from '@types/color';

// ── Converters de culori ──────────────────────────────────────────────
const toRgb   = converter('rgb');
const toHsl   = converter('hsl');
const toHsv   = converter('hsv');
const toOklch = converter('oklch');

// ── Helpers ───────────────────────────────────────────────────────────
function round(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

// =====================================================================
// Desde HEX
// =====================================================================

export function hexToRgb(hex: string): RGB {
  const c = toRgb(hex);
  return {
    r: round((c?.r ?? 0) * 255),
    g: round((c?.g ?? 0) * 255),
    b: round((c?.b ?? 0) * 255),
  };
}

export function hexToHsl(hex: string): HSL {
  const c = toHsl(hex);
  return {
    h: round(c?.h ?? 0),
    s: round((c?.s ?? 0) * 100),
    l: round((c?.l ?? 0) * 100),
  };
}

export function hexToHsv(hex: string): HSV {
  const c = toHsv(hex);
  return {
    h: round(c?.h ?? 0),
    s: round((c?.s ?? 0) * 100),
    v: round((c?.v ?? 0) * 100),
  };
}

export function hexToOklch(hex: string): OKLCH {
  const c = toOklch(hex);
  return {
    l: round(c?.l ?? 0),
    c: round(c?.c ?? 0),
    h: round(c?.h ?? 0),
  };
}

// =====================================================================
// Desde HSL
// =====================================================================

export function hslToHex(h: number, s: number, l: number): string {
  return formatHex({ mode: 'hsl', h, s: s / 100, l: l / 100 }) ?? '#000000';
}

export function hslToRgb(h: number, s: number, l: number): RGB {
  const c = toRgb({ mode: 'hsl', h, s: s / 100, l: l / 100 });
  return {
    r: round((c?.r ?? 0) * 255),
    g: round((c?.g ?? 0) * 255),
    b: round((c?.b ?? 0) * 255),
  };
}

export function hslToOklch(h: number, s: number, l: number): OKLCH {
  const c = toOklch({ mode: 'hsl', h, s: s / 100, l: l / 100 });
  return {
    l: round(c?.l ?? 0),
    c: round(c?.c ?? 0),
    h: round(c?.h ?? 0),
  };
}

// =====================================================================
// Desde HSV
// =====================================================================

export function hsvToHsl(h: number, s: number, v: number): HSL {
  const c = toHsl({ mode: 'hsv', h, s: s / 100, v: v / 100 });
  return {
    h: round(c?.h ?? 0),
    s: round((c?.s ?? 0) * 100),
    l: round((c?.l ?? 0) * 100),
  };
}

export function hsvToHex(h: number, s: number, v: number): string {
  return formatHex({ mode: 'hsv', h, s: s / 100, v: v / 100 }) ?? '#000000';
}

// =====================================================================
// Desde RGB
// =====================================================================

export function rgbToHex(r: number, g: number, b: number): string {
  return formatHex({ mode: 'rgb', r: r / 255, g: g / 255, b: b / 255 }) ?? '#000000';
}

export function rgbToHsl(r: number, g: number, b: number): HSL {
  const c = toHsl({ mode: 'rgb', r: r / 255, g: g / 255, b: b / 255 });
  return {
    h: round(c?.h ?? 0),
    s: round((c?.s ?? 0) * 100),
    l: round((c?.l ?? 0) * 100),
  };
}

// =====================================================================
// Objeto completo
// =====================================================================

/**
 * Construye un objeto `Color` completo a partir de un string HEX.
 * Esta es la función principal que usa el store para tener todos
 * los espacios de color sincronizados.
 */
export function buildColor(hex: string): Color {
  return {
    hex: formatHex(hex) ?? '#000000',
    rgb: hexToRgb(hex),
    hsl: hexToHsl(hex),
    hsv: hexToHsv(hex),
    oklch: hexToOklch(hex),
    alpha: parse(hex)?.alpha ?? 1,
  };
}

// =====================================================================
// Validación
// =====================================================================

export function isValidHex(str: string): boolean {
  return /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/.test(str);
}
