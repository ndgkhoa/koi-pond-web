import { cellHash, clamp, TAU } from '~/pond/core/math';
import type { Random } from '~/pond/core/random';
import { CELL_HEIGHT, CELL_WIDTH, type Stage } from '~/pond/core/stage';
import {
  MOSS_CODES,
  pickCode,
  ShoreGlow,
  type ShoreGlyph,
  STONE_CODES,
  STONE_RIM_CODE,
} from '~/pond/scenery/shore-palette';
import type { Shoreline } from '~/pond/scenery/shoreline';

export interface Stone {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly phase: number;
  readonly roughness: number;
  readonly keepsPadsClear: boolean;
}

const BASIN_SPACING = 1.3;

export const createShoreStones = (
  stage: Stage,
  shoreline: Shoreline,
  basin: Stone,
  random: Random,
): Stone[] => {
  const base = clamp(stage.shortSide * 0.085, 36, 80);
  const x = basin.x + basin.r + base * BASIN_SPACING;
  const y3 = stage.height * random.range(0.5, 0.62);
  const spots: readonly (readonly [number, number, number])[] = [
    [x, shoreline.topEdge(x) + base * 0.35, 0.55],
    [shoreline.rightEdge(y3) - base * 0.1, y3, 0.9],
  ];
  return spots.map(([sx, sy, scale]) => ({
    x: sx,
    y: sy,
    r: base * scale,
    phase: random.range(0, TAU),
    roughness: 1,
    keepsPadsClear: false,
  }));
};

const stoneEdge = (stone: Stone, angle: number): number =>
  stone.r *
  (1 +
    stone.roughness *
      (0.12 * Math.sin(angle * 3 + stone.phase) + 0.07 * Math.sin(angle * 5 + stone.phase * 2)));

export const stoneGap = (stones: readonly Stone[], px: number, py: number): number => {
  let gap = Number.POSITIVE_INFINITY;
  for (const stone of stones) {
    const dx = px - stone.x;
    const dy = py - stone.y;
    gap = Math.min(gap, Math.hypot(dx, dy) - stoneEdge(stone, Math.atan2(dy, dx)));
  }
  return gap;
};

const litStone = (dx: number, dy: number, edge: number, hash: number): ShoreGlyph => {
  const nx = dx / edge;
  const ny = dy / edge;
  const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
  const lit = clamp(0.02 - 0.45 * nx - 0.55 * ny + 0.55 * nz + (hash - 0.5) * 0.12, 0, 0.999);
  return { code: pickCode(STONE_CODES, lit), glow: ShoreGlow.ground };
};

export const stoneGlyph = (
  stones: readonly Stone[],
  col: number,
  row: number,
  px: number,
  py: number,
): ShoreGlyph | null => {
  for (const stone of stones) {
    const dx = px - stone.x;
    const dy = py - stone.y;
    const d = Math.hypot(dx, dy);
    const edge = stoneEdge(stone, Math.atan2(dy, dx));
    const band = CELL_WIDTH + ((CELL_HEIGHT - CELL_WIDTH) * Math.abs(dy)) / Math.max(d, 1);
    if (d > edge + band * 0.9) continue;
    const hash = cellHash(col, row);
    if (d > edge) return { code: pickCode(MOSS_CODES, hash), glow: ShoreGlow.moss };
    if (d > edge - band * 0.9) return { code: STONE_RIM_CODE, glow: ShoreGlow.ground };
    return litStone(dx, dy, edge, hash);
  }
  return null;
};

export const stoneBedShadow = (stones: readonly Stone[], px: number, py: number): number => {
  let shadow = 0;
  for (const s of stones) {
    const reach = Math.hypot(px - s.x - s.r * 0.35, py - s.y - s.r * 0.45) / s.r;
    shadow = Math.max(shadow, clamp(1.15 - reach, 0, 1) * 1.2);
  }
  return shadow;
};
