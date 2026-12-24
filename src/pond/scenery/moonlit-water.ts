import { cellHash } from '~/pond/core/math';
import type { Random } from '~/pond/core/random';
import type { Stage } from '~/pond/core/stage';
import { type GlyphCode, glyphCodes, hexToRgb } from '~/pond/render/glyph-palette';

export interface MoonReflection {
  readonly x: number;
  readonly y: number;
  readonly rx: number;
  readonly ry: number;
}

const WATER_RAMP = ' .,-~_';
const MOON_RAMP = ' -==';
const WATER_CODES = ['#395a55', '#5b857c', '#8db6a9'].map((tone) => glyphCodes(tone, WATER_RAMP));
const MOON_CODES = ['#a8b88a', '#d6e2b0', '#f4f8dc'].map((tone) => glyphCodes(tone, MOON_RAMP));
const WATER_GLOW = hexToRgb('#233f3b');
const MOON_GLOW = hexToRgb('#a6b880');

export const createMoonReflection = (stage: Stage, random: Random): MoonReflection => ({
  x: stage.width * random.range(0.24, 0.34),
  y: stage.height * random.range(0.24, 0.3),
  rx: stage.shortSide * 0.26,
  ry: stage.shortSide * 0.11,
});

export const moonLight = (moon: MoonReflection, px: number, py: number): number => {
  const dx = (px - moon.x) / moon.rx;
  const dy = (py - moon.y) / moon.ry;
  const m = Math.max(0, 1 - Math.hypot(dx, dy));
  return m * m;
};

export const waterWave = (col: number, row: number, t: number): number =>
  Math.sin(col * 0.29 + t * 0.6 + Math.sin(row * 0.5 + t * 0.25) * 1.8) *
  Math.sin(row * 1.05 - t * 0.45 + col * 0.04);

const moonTone = (streak: number): number => {
  if (streak > 0.45) return 2;
  return streak > 0.25 ? 1 : 0;
};

const waterTone = (w: number, dim: boolean): number => {
  if (dim) return 0;
  return w > 0.62 ? 2 : 1;
};

const moonStreakCode = (
  col: number,
  row: number,
  t: number,
  light: number,
  wave: number,
): GlyphCode | null => {
  const streak = light + wave * 0.18 + (cellHash(col, row) - 0.5) * 0.1;
  const broken = Math.sin(col * 0.45 + Math.sin(row * 1.7) * 2 + t * 1.1) > 0.35 + light * 0.4;
  if (streak <= 0.12 || broken) return null;
  return MOON_CODES[moonTone(streak)]?.[streak > 0.3 ? 3 : 2] ?? null;
};

const STILL_WATER_THRESHOLD = 0.12;
const WATER_THRESHOLDS = [STILL_WATER_THRESHOLD, 0.42, 0.5, 0.6, 0.7];

const waterRampIndex = (w: number, calm: number): number => {
  if (w < STILL_WATER_THRESHOLD + calm) return 0;
  let index = 1;
  while (index < WATER_THRESHOLDS.length && w >= (WATER_THRESHOLDS[index] ?? 0)) index++;
  return index;
};

export const waterCode = (
  col: number,
  row: number,
  t: number,
  wave: number,
  light: number,
  dim: boolean,
  level: number,
  calm: number,
): GlyphCode => {
  if (light > 0.08 && !dim) {
    const streak = moonStreakCode(col, row, t, light, wave);
    if (streak !== null) return streak;
  }
  const w = 0.38 + level + wave * 0.26 + (cellHash(col, row) - 0.5) * 0.3;
  return WATER_CODES[waterTone(w, dim)]?.[waterRampIndex(w, calm)] ?? 0;
};

export const writeWaterGlow = (
  out: Uint8ClampedArray,
  offset: number,
  light: number,
  wave: number,
  shade: number,
): void => {
  const k = (0.85 + wave * 0.15) * shade;
  for (let c = 0; c < 3; c++) {
    out[offset + c] = ((WATER_GLOW[c] ?? 0) * (1 - light) + (MOON_GLOW[c] ?? 0) * light * 1.6) * k;
  }
};
