import { CELL_HEIGHT, CELL_WIDTH, type Stage } from '~/pond/core/stage';
import { createGlyphAtlas, type GlyphAtlas } from '~/pond/render/glyph-atlas';
import { EMPTY_GLYPH, GLYPH_CHARSET } from '~/pond/render/glyph-palette';

const NEVER_DRAWN = 0xfffe;

export class GlyphLayer {
  readonly #ctx: CanvasRenderingContext2D;
  #atlas: GlyphAtlas | null = null;
  #drawn = new Uint16Array(0);
  #edgesX = new Int32Array(0);
  #edgesY = new Int32Array(0);
  #cols = 0;

  readonly #canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.#canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not available for the glyph layer');
    this.#ctx = ctx;
  }

  resize(stage: Stage, dpr: number): void {
    this.#canvas.width = Math.round(stage.width * dpr);
    this.#canvas.height = Math.round(stage.height * dpr);
    this.#atlas = createGlyphAtlas(dpr);
    this.#cols = stage.cols;
    this.#drawn = new Uint16Array(stage.cols * stage.rows).fill(NEVER_DRAWN);
    this.#edgesX = Int32Array.from({ length: stage.cols + 1 }, (_, c) =>
      Math.round(c * CELL_WIDTH * dpr),
    );
    this.#edgesY = Int32Array.from({ length: stage.rows + 1 }, (_, r) =>
      Math.round(r * CELL_HEIGHT * dpr),
    );
    this.#ctx.imageSmoothingEnabled = true;
  }

  draw(cells: Uint16Array): number {
    const atlas = this.#atlas;
    if (!atlas) return 0;
    let changed = 0;
    for (let i = 0; i < cells.length; i++) {
      const code = cells[i] ?? EMPTY_GLYPH;
      if (this.#drawn[i] === code) continue;
      this.#drawn[i] = code;
      this.#paintCell(atlas, i, code);
      changed++;
    }
    return changed;
  }

  #paintCell(atlas: GlyphAtlas, index: number, code: number): void {
    const col = index % this.#cols;
    const row = (index - col) / this.#cols;
    const x0 = this.#edgesX[col] ?? 0;
    const y0 = this.#edgesY[row] ?? 0;
    const w = (this.#edgesX[col + 1] ?? x0) - x0;
    const h = (this.#edgesY[row + 1] ?? y0) - y0;
    this.#ctx.clearRect(x0, y0, w, h);
    if (code === EMPTY_GLYPH) return;
    const charIndex = code % GLYPH_CHARSET.length;
    if (charIndex === 0) return;
    const sx = charIndex * atlas.cellWidth;
    const sy = ((code - charIndex) / GLYPH_CHARSET.length) * atlas.cellHeight;
    this.#ctx.drawImage(atlas.canvas, sx, sy, atlas.cellWidth, atlas.cellHeight, x0, y0, w, h);
  }
}
