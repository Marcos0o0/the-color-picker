export type ColorSpace = 'hex' | 'rgb' | 'hsl' | 'hsv' | 'oklch' | 'lch' | 'p3' | 'cmyk';

export interface RGB {
  r: number;
  g: number;
  b: number;
  a?: number;
}

export interface HSL {
  h: number;
  s: number;
  l: number;
  a?: number;
}

export interface HSV {
  h: number;
  s: number;
  v: number;
  a?: number;
}

export interface OKLCH {
  l: number;
  c: number;
  h: number;
  a?: number;
}

export interface Color {
  hex: string;
  rgb: RGB;
  hsl: HSL;
  hsv: HSV;
  oklch: OKLCH;
  alpha: number;
}

export interface PaletteColor extends Color {
  name?: string;
  role?: string;
}

export type HarmonyType = 
  | 'monochromatic' 
  | 'analogous' 
  | 'complementary' 
  | 'split-complementary' 
  | 'triadic' 
  | 'tetradic' 
  | 'tonal-scale';

export interface Palette {
  id: string;
  name: string;
  colors: PaletteColor[];
  harmony: HarmonyType;
  createdAt: number;
}

export interface ContrastResult {
  ratio: number;
  aa_normal: boolean;
  aa_large: boolean;
  aaa_normal: boolean;
  aaa_large: boolean;
  grade: 'AAA' | 'AA' | 'AA Large' | 'Fail';
}

export interface PickerState {
  color: Color;
  history: string[];
  activeFormat: ColorSpace;
  alpha: number;
}
