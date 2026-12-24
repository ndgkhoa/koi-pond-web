import { CELL_HEIGHT, CELL_WIDTH, type Stage } from '~/pond/core/stage';
import { GOLD_INK_INDEX, INK_STYLES } from '~/pond/render/ink-styles';

export interface LightSpot {
  x: number;
  y: number;
  brightness: number;
}

const FAINTEST_VISIBLE = 0.12;
const HALO_COLS = 2;
const HALO_ROWS = 1;
const HALO_GAIN = 1.6;
const GOLD = INK_STYLES[GOLD_INK_INDEX];
const BRIGHT_STEP = 3;

const addHalo = (
  out: Uint8ClampedArray,
  stage: Stage,
  col: number,
  row: number,
  brightness: number,
): void => {
  for (let r = Math.max(0, row - HALO_ROWS); r <= Math.min(stage.rows - 1, row + HALO_ROWS); r++) {
    for (
      let c = Math.max(0, col - HALO_COLS);
      c <= Math.min(stage.cols - 1, col + HALO_COLS);
      c++
    ) {
      const offset = (r * stage.cols + c) * 4;
      for (let channel = 0; channel < 3; channel++) {
        const base = out[offset + channel] ?? 0;
        out[offset + channel] = base + (GOLD?.glow[channel] ?? 0) * brightness * HALO_GAIN;
      }
    }
  }
};

export const paintLightSpots = (
  lights: readonly LightSpot[],
  stage: Stage,
  cells: Uint16Array,
  out: Uint8ClampedArray,
): void => {
  for (const light of lights) {
    const col = Math.floor(light.x / CELL_WIDTH);
    const row = Math.floor(light.y / CELL_HEIGHT);
    const onStage = col >= 0 && row >= 0 && col < stage.cols && row < stage.rows;
    if (!onStage || light.brightness < FAINTEST_VISIBLE) continue;
    const tone = light.brightness > 0.5 ? 2 : 1;
    const code = GOLD?.codes[tone]?.[Math.round(light.brightness * BRIGHT_STEP)];
    if (code === undefined) continue;
    cells[row * stage.cols + col] = code;
    addHalo(out, stage, col, row, light.brightness);
  }
};
