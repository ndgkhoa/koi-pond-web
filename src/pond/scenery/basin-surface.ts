import { CELL_HEIGHT, CELL_WIDTH, type Stage } from '~/pond/core/stage';
import { glyphCodes, hexToRgb } from '~/pond/render/glyph-palette';
import { BASIN_WATER_CODE, type StoneBasin } from '~/pond/scenery/stone-basin';

export interface BasinSurface {
  readonly basin: StoneBasin;
  readonly glow: number;
  waveAt(reach: number): number;
}

const RING_LIGHT = 0.6;
const WATER_TIERS = ['#5b857c', '#74a092', '#8db6a9', '#a8cfc0', '#e0f4ea'].map((color) =>
  glyphCodes(color, ':.'),
);
const STILL_GLOW = hexToRgb('#233f3b');
const LIT_GLOW = hexToRgb('#6f9488');

const waterCode = (col: number, row: number, wave: number): number => {
  const tier = Math.min(WATER_TIERS.length - 1, Math.floor(wave * WATER_TIERS.length));
  return WATER_TIERS[tier]?.[(col + row) & 1] ?? BASIN_WATER_CODE;
};

export const paintBasinSurface = (
  surface: BasinSurface,
  stage: Stage,
  cells: Uint16Array,
  out: Uint8ClampedArray,
): void => {
  const { basin } = surface;
  const reachCols = Math.floor(basin.bowl / CELL_WIDTH);
  const reachRows = Math.floor(basin.bowl / CELL_HEIGHT);
  for (let row = basin.row - reachRows; row <= basin.row + reachRows; row++) {
    for (let col = basin.col - reachCols; col <= basin.col + reachCols; col++) {
      const i = row * stage.cols + col;
      if (cells[i] !== BASIN_WATER_CODE) continue;
      const dx = (col - basin.col) * CELL_WIDTH;
      const dy = (row - basin.row) * CELL_HEIGHT;
      const wave = surface.waveAt(Math.hypot(dx, dy) / basin.bowl);
      const light = Math.min(1, surface.glow + wave * RING_LIGHT);
      cells[i] = waterCode(col, row, wave);
      for (let c = 0; c < 3; c++) {
        const still = STILL_GLOW[c] ?? 0;
        out[i * 4 + c] = still + ((LIT_GLOW[c] ?? 0) - still) * light;
      }
    }
  }
};
