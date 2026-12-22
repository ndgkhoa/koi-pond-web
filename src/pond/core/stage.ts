export const CELL_WIDTH = 7;
export const CELL_HEIGHT = 12;
export const GLYPH_FONT_SIZE = 12;

export interface Stage {
  readonly width: number;
  readonly height: number;
  readonly cols: number;
  readonly rows: number;
  readonly shortSide: number;
}

export const createStage = (width: number, height: number): Stage => {
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  return {
    width: w,
    height: h,
    cols: Math.ceil(w / CELL_WIDTH),
    rows: Math.ceil(h / CELL_HEIGHT),
    shortSide: Math.min(w, h),
  };
};

export const cellCenterX = (col: number): number => (col + 0.5) * CELL_WIDTH;
export const cellCenterY = (row: number): number => (row + 0.5) * CELL_HEIGHT;
