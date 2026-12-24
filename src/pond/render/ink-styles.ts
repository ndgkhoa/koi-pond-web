import { type GlyphCode, glyphCodes, hexToRgb, type RgbColor } from '~/pond/render/glyph-palette';

interface InkDefinition {
  readonly key: RgbColor;
  readonly ramp: string;
  readonly tones: readonly [string, string, string];
  readonly glow: string;
  readonly shadowBelow?: number;
}

export interface InkStyle {
  readonly ramp: string;
  readonly codes: readonly (readonly GlyphCode[])[];
  readonly glow: RgbColor;
  readonly shadowBelow: number;
  readonly key: RgbColor;
}

const SOLID_RAMP = '.:^oO00';

const INK_DEFINITIONS: readonly InkDefinition[] = [
  {
    key: [1, 0, 0],
    ramp: SOLID_RAMP,
    tones: ['#3f4a8c', '#5f6fd0', '#8a98f0'],
    glow: '#28306a',
    shadowBelow: 0.3,
  },
  { key: [0, 1, 0], ramp: SOLID_RAMP, tones: ['#9a3a22', '#f0602e', '#ff8a52'], glow: '#7a2a16' },
  { key: [0, 0, 1], ramp: '.:::ooO', tones: ['#2f7a3c', '#4fbf5a', '#86e070'], glow: '#245a2c' },
  { key: [1, 1, 0], ramp: SOLID_RAMP, tones: ['#8f8a80', '#d8d2c4', '#fbf6ea'], glow: '#5a5850' },
  { key: [0, 1, 1], ramp: '.:^oO0@', tones: ['#9a7a1e', '#efc23a', '#ffe070'], glow: '#6a5214' },
  { key: [1, 0, 1], ramp: '.-~oO', tones: ['#6f9488', '#a8cfc0', '#e0f4ea'], glow: '#4a6a60' },
  { key: [1, 1, 1], ramp: "'**", tones: ['#b8708a', '#f2a0b8', '#ffd0de'], glow: '#6e3a4c' },
];

export const INK_STYLES: readonly InkStyle[] = INK_DEFINITIONS.map((ink) => ({
  key: ink.key,
  ramp: ink.ramp,
  codes: ink.tones.map((tone) => glyphCodes(tone, ink.ramp)),
  glow: hexToRgb(ink.glow),
  shadowBelow: ink.shadowBelow ?? 0,
}));

export const GOLD_INK_INDEX = INK_STYLES.findIndex(
  ({ key: [r, g, b] }) => r === 0 && g === 1 && b === 1,
);
export const BLOSSOM_INK_INDEX = INK_STYLES.length - 1;
export const NO_INK = -1;

export const nearestInk = (r: number, g: number, b: number): number => {
  let best = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const [index, { key }] of INK_STYLES.entries()) {
    const distance = (r - key[0]) ** 2 + (g - key[1]) ** 2 + (b - key[2]) ** 2;
    if (distance < bestDistance) {
      best = index;
      bestDistance = distance;
    }
  }
  return best;
};
