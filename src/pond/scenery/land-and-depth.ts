import { cellHash, clamp } from '~/pond/core/math';
import type { Random } from '~/pond/core/random';
import { CELL_HEIGHT, type Stage } from '~/pond/core/stage';
import {
  BARE_GROUND_CODE,
  FALLEN_PETAL_CODES,
  GRASS_CODES,
  MOSS_CODES,
  pickCode,
  ShoreGlow,
  type ShoreGlyph,
} from '~/pond/scenery/shore-palette';
import type { Shoreline } from '~/pond/scenery/shoreline';

export interface BedHollow {
  readonly x: number;
  readonly y: number;
  readonly r: number;
}

export interface WaterDepth {
  readonly shade: number;
  readonly level: number;
}

const CALM_START_GAP = 40;
const CALM_REACH = 130;
const CALM_BASE = 0.16;
const CALM_PATCH_SWING = 0.12;

export const waterCalm = (px: number, py: number, gap: number): number => {
  const offshore = clamp((gap - CALM_START_GAP) / CALM_REACH, 0, 1);
  const patch =
    Math.sin(px * 0.011 + Math.sin(py * 0.013) * 1.6) * Math.sin(py * 0.021 + px * 0.004);
  return offshore * (CALM_BASE + CALM_PATCH_SWING * patch);
};

export const createBedHollows = (
  stage: Stage,
  shoreline: Shoreline,
  random: Random,
): BedHollow[] => {
  const hollows: BedHollow[] = [];
  for (let tries = 0; hollows.length < 4 && tries < 60; tries++) {
    const x = random.range(0.1, 0.85) * stage.width;
    const y = random.range(0.25, 0.9) * stage.height;
    const r = random.range(50, 110);
    if (shoreline.gap(x, y) > r + 40) hollows.push({ x, y, r });
  }
  return hollows;
};

export const landGlyph = (
  col: number,
  row: number,
  px: number,
  py: number,
  gap: number,
  tuftPhase: readonly [number, number],
): ShoreGlyph => {
  const hash = cellHash(col, row);
  if (gap > -CELL_HEIGHT * 1.1) {
    const code =
      hash < 0.3 ? pickCode(FALLEN_PETAL_CODES, cellHash(row, col)) : pickCode(MOSS_CODES, hash);
    return { code, glow: ShoreGlow.moss };
  }
  const tuft =
    Math.sin(px * 0.07 + tuftPhase[0]) * Math.sin(py * 0.09 + tuftPhase[1]) > 0.35 || hash < 0.07;
  const code = tuft ? pickCode(GRASS_CODES, cellHash(row * 5 + 1, col * 3)) : BARE_GROUND_CODE;
  return { code, glow: ShoreGlow.ground };
};

export const waterDepth = (
  stage: Stage,
  px: number,
  py: number,
  gap: number,
  bedShadow: number,
): WaterDepth => {
  const fadeReach = clamp(stage.shortSide * 0.08, 36, 80);
  const fade = clamp(Math.min(px, stage.height - py) / fadeReach, 0, 1) ** 0.8;
  const shallow = clamp(1 - gap / 46, 0, 1);
  const deep = clamp((gap - 70) / (stage.shortSide * 0.45), 0, 1);
  return {
    shade: (0.55 + 0.45 * fade) * (1 + 0.4 * shallow - 0.3 * deep) * (1 - 0.45 * bedShadow),
    level: 0.14 * shallow - 0.12 * deep - 0.12 * bedShadow,
  };
};

export const hollowShadow = (hollows: readonly BedHollow[], px: number, py: number): number => {
  let shadow = 0;
  for (const h of hollows) {
    shadow = Math.max(shadow, clamp(1 - Math.hypot(px - h.x, py - h.y) / h.r, 0, 1) ** 0.7);
  }
  return shadow;
};
