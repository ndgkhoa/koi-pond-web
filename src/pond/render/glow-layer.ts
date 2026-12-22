import { CELL_HEIGHT, CELL_WIDTH, type Stage } from '~/pond/core/stage';

const GLOW_BLUR_CELLS = 1.6;
const POND_WATER = '#121c19';

const context2d = (canvas: HTMLCanvasElement): CanvasRenderingContext2D => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is not available for the glow layer');
  return ctx;
};

export class GlowLayer {
  readonly #ctx: CanvasRenderingContext2D;
  readonly #sharp = document.createElement('canvas');
  readonly #sharpCtx = context2d(this.#sharp);
  readonly #soft = document.createElement('canvas');
  readonly #softCtx = context2d(this.#soft);
  #image: ImageData | null = null;
  #stage: Stage | null = null;

  readonly #canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.#canvas = canvas;
    this.#ctx = context2d(canvas);
  }

  get pixels(): Uint8ClampedArray {
    return this.#image?.data ?? new Uint8ClampedArray(0);
  }

  resize(stage: Stage, dpr: number): void {
    this.#stage = stage;
    this.#canvas.width = Math.round(stage.width * dpr);
    this.#canvas.height = Math.round(stage.height * dpr);
    this.#ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const layer of [this.#sharp, this.#soft]) {
      layer.width = stage.cols;
      layer.height = stage.rows;
    }
    this.#image = this.#sharpCtx.createImageData(stage.cols, stage.rows);
    this.#image.data.fill(255);
  }

  present(): void {
    const stage = this.#stage;
    if (!(stage && this.#image)) return;
    this.#sharpCtx.putImageData(this.#image, 0, 0);
    this.#softCtx.clearRect(0, 0, stage.cols, stage.rows);
    this.#softCtx.filter = `blur(${GLOW_BLUR_CELLS}px)`;
    this.#softCtx.drawImage(this.#sharp, 0, 0);
    this.#softCtx.filter = 'none';
    this.#ctx.fillStyle = POND_WATER;
    this.#ctx.fillRect(0, 0, stage.width, stage.height);
    this.#ctx.imageSmoothingEnabled = true;
    this.#ctx.drawImage(this.#soft, 0, 0, stage.cols * CELL_WIDTH, stage.rows * CELL_HEIGHT);
  }
}
