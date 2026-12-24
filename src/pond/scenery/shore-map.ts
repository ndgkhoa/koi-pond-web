import { cellHash } from '~/pond/core/math';
import { CELL_HEIGHT, CELL_WIDTH, cellCenterX, cellCenterY, type Stage } from '~/pond/core/stage';
import { EMPTY_GLYPH } from '~/pond/render/glyph-palette';
import { hollowShadow, landGlyph, waterCalm, waterDepth } from '~/pond/scenery/land-and-depth';
import { moonLight } from '~/pond/scenery/moonlit-water';
import type { PondLayout } from '~/pond/scenery/pond-layout';
import { canopyGlyph } from '~/pond/scenery/sakura-canopy';
import type { ShoreGlyph } from '~/pond/scenery/shore-palette';
import { stoneBedShadow, stoneGlyph } from '~/pond/scenery/shore-stones';
import { basinGlyph } from '~/pond/scenery/stone-basin';

export interface ShoreMap {
  readonly codes: Uint16Array;
  readonly glow: Uint8Array;
  readonly waterShade: Float32Array;
  readonly waterLevel: Float32Array;
  readonly waterCalm: Float32Array;
  readonly moonLight: Float32Array;
}

const shoreGlyphAt = (
  layout: PondLayout,
  col: number,
  row: number,
  px: number,
  py: number,
  gap: number,
): ShoreGlyph | null =>
  basinGlyph(layout.basin, col, row, cellHash(col, row)) ??
  canopyGlyph(layout.canopy, col, row, px, py) ??
  stoneGlyph(layout.stones, col, row, px, py) ??
  (gap < 0 ? landGlyph(col, row, px, py, gap, layout.tuftPhase) : null);

export const buildShoreMap = (layout: PondLayout): ShoreMap => {
  const { cols, rows } = layout.stage;
  const size = cols * rows;
  const map: ShoreMap = {
    codes: new Uint16Array(size).fill(EMPTY_GLYPH),
    glow: new Uint8Array(size),
    waterShade: new Float32Array(size),
    waterLevel: new Float32Array(size),
    waterCalm: new Float32Array(size),
    moonLight: new Float32Array(size),
  };
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const i = row * cols + col;
      const px = cellCenterX(col);
      const py = cellCenterY(row);
      const gap = layout.shoreline.gap(px, py);
      const shore = shoreGlyphAt(layout, col, row, px, py, gap);
      if (shore) {
        map.codes[i] = shore.code;
        map.glow[i] = shore.glow;
        continue;
      }
      const bed = Math.max(
        hollowShadow(layout.hollows, px, py),
        stoneBedShadow(layout.stones, px, py),
      );
      const depth = waterDepth(layout.stage, px, py, gap, bed);
      map.waterShade[i] = depth.shade;
      map.waterLevel[i] = depth.level;
      map.waterCalm[i] = waterCalm(px, py, gap);
      map.moonLight[i] = moonLight(layout.moon, px, py);
    }
  }
  return map;
};

export const isOpenWater = (shore: ShoreMap, stage: Stage, px: number, py: number): boolean => {
  const col = Math.floor(px / CELL_WIDTH);
  const row = Math.floor(py / CELL_HEIGHT);
  if (col < 0 || row < 0 || col >= stage.cols || row >= stage.rows) return false;
  return shore.codes[row * stage.cols + col] === EMPTY_GLYPH;
};
