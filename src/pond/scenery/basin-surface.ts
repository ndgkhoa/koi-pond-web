import { CELL_HEIGHT, CELL_WIDTH, type Stage } from '~/pond/core/stage';
import { glyphCode, hexToRgb } from '~/pond/render/glyph-palette';
import { BASIN_WATER_CODE, type StoneBasin } from '~/pond/scenery/stone-basin';

export interface BasinSurface {
  readonly basin: StoneBasin;
  readonly glow: number;
  readonly flowing: boolean;
  waveAt(reach: number): number;
}

const CREST = 0.5;
const SWELL = 0.28;
const STILL_CODES = [BASIN_WATER_CODE, glyphCode('#5b857c', ':')] as const;
const SWELL_CODE = glyphCode('#a8cfc0', '~');
const CREST_CODE = glyphCode('#e0f4ea', 'o');
const STREAM_CODE = glyphCode('#e0f4ea', '-');
const STILL_GLOW = hexToRgb('#233f3b');
const LIT_GLOW = hexToRgb('#6f9488');

const waterCode = (surface: BasinSurface, col: number, row: number, wave: number): number => {
  const { basin, flowing } = surface;
  if (flowing && row === basin.row && col <= basin.col) {
    return col === basin.col ? CREST_CODE : STREAM_CODE;
  }
  if (wave > CREST) return CREST_CODE;
  return wave > SWELL ? SWELL_CODE : STILL_CODES[(col + row) & 1 ? 0 : 1];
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
      const light = Math.min(1, surface.glow * 0.7 + wave * 0.4);
      cells[i] = waterCode(surface, col, row, wave);
      for (let c = 0; c < 3; c++) {
        const still = STILL_GLOW[c] ?? 0;
        out[i * 4 + c] = still + ((LIT_GLOW[c] ?? 0) - still) * light;
      }
    }
  }
};
