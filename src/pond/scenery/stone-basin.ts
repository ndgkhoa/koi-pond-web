import { clamp } from '~/pond/core/math';
import type { Random } from '~/pond/core/random';
import { CELL_HEIGHT, CELL_WIDTH, cellCenterX, cellCenterY, type Stage } from '~/pond/core/stage';
import { glyphCode } from '~/pond/render/glyph-palette';
import {
  MOSS_CODES,
  pickCode,
  ShoreGlow,
  type ShoreGlyph,
  STONE_CODES,
} from '~/pond/scenery/shore-palette';
import type { Stone } from '~/pond/scenery/shore-stones';
import type { Shoreline } from '~/pond/scenery/shoreline';

export interface StoneBasin extends Stone {
  readonly col: number;
  readonly row: number;
  readonly bowl: number;
  readonly mouthCol: number;
  readonly footCol: number;
}

const BOWL_RATIO = 0.7;
const MOUTH_OFFSET_COLS = 2;
const SPOUT_OVERHANG_COLS = 3;
const BAMBOO_NODE_SPACING = 5;
const BAMBOO_NODE_OFFSET = 3;
const FOOT_MOSS_RADIUS = 19;
const EDGE_MARGIN = 8;

export const BASIN_WATER_CODE = glyphCode('#5b857c', '.');
const BAMBOO_CODE = glyphCode('#d6e2b0', '=');
const BAMBOO_NODE_CODE = glyphCode('#a8b88a', '#');

export const createStoneBasin = (
  stage: Stage,
  shoreline: Shoreline,
  canopyLeft: number,
  random: Random,
): StoneBasin => {
  const r = clamp(stage.shortSide * 0.08, 46, 74);
  const spout = SPOUT_OVERHANG_COLS * CELL_WIDTH;
  const leftmost = r + spout + EDGE_MARGIN;
  const rightmost = Math.max(leftmost, canopyLeft - r - EDGE_MARGIN);
  const x = clamp(stage.width * random.range(0.52, 0.6), leftmost, rightmost);
  const y = Math.max(r + EDGE_MARGIN, shoreline.topEdge(x) + r * 0.3);
  const col = Math.floor(x / CELL_WIDTH);
  const row = Math.ceil(y / CELL_HEIGHT);
  const bowl = r * BOWL_RATIO;
  return {
    x: cellCenterX(col),
    y: cellCenterY(row),
    r,
    phase: 0,
    roughness: 0,
    keepsPadsClear: true,
    col,
    row,
    bowl,
    mouthCol: col - MOUTH_OFFSET_COLS,
    footCol: col - Math.ceil((r + spout) / CELL_WIDTH),
  };
};

const spoutCode = (basin: StoneBasin, col: number): number =>
  (basin.mouthCol - col) % BAMBOO_NODE_SPACING === BAMBOO_NODE_OFFSET
    ? BAMBOO_NODE_CODE
    : BAMBOO_CODE;

export const basinGlyph = (
  basin: StoneBasin,
  col: number,
  row: number,
  hash: number,
): ShoreGlyph | null => {
  if (row === basin.row && col >= basin.footCol && col <= basin.mouthCol) {
    return { code: spoutCode(basin, col), glow: ShoreGlow.ground };
  }
  const dx = (col - basin.col) * CELL_WIDTH;
  const dy = (row - basin.row) * CELL_HEIGHT;
  const d = Math.hypot(dx, dy);
  if (d <= basin.bowl) return { code: BASIN_WATER_CODE, glow: ShoreGlow.ground };
  if (d <= basin.r) {
    const lit = clamp(0.62 - (0.26 * (dx + dy)) / basin.r, 0, 0.999);
    return { code: pickCode(STONE_CODES, lit), glow: ShoreGlow.ground };
  }
  const footDistance = Math.hypot((col - basin.footCol) * CELL_WIDTH, dy);
  if (d > basin.r + CELL_HEIGHT && footDistance > FOOT_MOSS_RADIUS) return null;
  return { code: pickCode(MOSS_CODES, hash), glow: ShoreGlow.moss };
};
