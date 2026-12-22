import { CELL_HEIGHT, CELL_WIDTH, type Stage } from '~/pond/core/stage';
import { NO_INK, nearestInk } from '~/pond/render/ink-styles';

const INK_FLOOR = 14;
const VALUE_GAIN = 1.1;

export class SceneBuffer {
  readonly #canvas = document.createElement('canvas');
  readonly #ctx: CanvasRenderingContext2D;
  #cols = 0;
  #rows = 0;
  inks = new Int8Array(0);
  values = new Float32Array(0);

  constructor() {
    const ctx = this.#canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Canvas 2D is not available for the scene buffer');
    this.#ctx = ctx;
  }

  resize(stage: Stage): void {
    this.#cols = stage.cols;
    this.#rows = stage.rows;
    this.#canvas.width = stage.cols;
    this.#canvas.height = stage.rows;
    this.inks = new Int8Array(stage.cols * stage.rows);
    this.values = new Float32Array(stage.cols * stage.rows);
  }

  begin(): CanvasRenderingContext2D {
    const ctx = this.#ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, this.#cols, this.#rows);
    ctx.setTransform(1 / CELL_WIDTH, 0, 0, 1 / CELL_HEIGHT, 0, 0);
    return ctx;
  }

  classify(): void {
    const data = this.#ctx.getImageData(0, 0, this.#cols, this.#rows).data;
    for (let i = 0; i < this.inks.length; i++) {
      const o = i * 4;
      const r = data[o] ?? 0;
      const g = data[o + 1] ?? 0;
      const b = data[o + 2] ?? 0;
      const peak = Math.max(r, g, b);
      if (peak < INK_FLOOR) {
        this.inks[i] = NO_INK;
        continue;
      }
      this.inks[i] = nearestInk(r / peak, g / peak, b / peak);
      this.values[i] = Math.min(1, (peak / 255) * VALUE_GAIN);
    }
  }
}
