import { CELL_HEIGHT, CELL_WIDTH, GLYPH_FONT_SIZE } from '~/pond/core/stage';
import { GLYPH_CHARSET, paletteSnapshot } from '~/pond/render/glyph-palette';

const GLYPH_FONT_STACK = 'Menlo, "SF Mono", Consolas, "DejaVu Sans Mono", monospace';

export interface GlyphAtlas {
  readonly canvas: HTMLCanvasElement;
  readonly cellWidth: number;
  readonly cellHeight: number;
}

export const createGlyphAtlas = (dpr: number): GlyphAtlas => {
  const palette = paletteSnapshot();
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(GLYPH_CHARSET.length * CELL_WIDTH * dpr);
  canvas.height = Math.ceil(palette.length * CELL_HEIGHT * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is not available for the glyph atlas');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.font = `${GLYPH_FONT_SIZE}px ${GLYPH_FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [row, color] of palette.entries()) {
    ctx.fillStyle = color;
    for (let col = 1; col < GLYPH_CHARSET.length; col++) {
      ctx.fillText(GLYPH_CHARSET.charAt(col), (col + 0.5) * CELL_WIDTH, (row + 0.5) * CELL_HEIGHT);
    }
  }
  return { canvas, cellWidth: CELL_WIDTH * dpr, cellHeight: CELL_HEIGHT * dpr };
};
