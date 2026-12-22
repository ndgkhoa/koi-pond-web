export const GLYPH_CHARSET = ' .,:;\'^"-~=_oO0@e&8#%*|/\\vY';
export const EMPTY_GLYPH = 0xffff;

export type GlyphCode = number;
export type RgbColor = readonly [number, number, number];

const paletteColors: string[] = [];

const colorIndex = (color: string): number => {
  const existing = paletteColors.indexOf(color);
  return existing >= 0 ? existing : paletteColors.push(color) - 1;
};

export const glyphCode = (color: string, char: string): GlyphCode => {
  const charIndex = GLYPH_CHARSET.indexOf(char);
  if (charIndex < 0) throw new Error(`Glyph "${char}" is not in the charset`);
  return colorIndex(color) * GLYPH_CHARSET.length + charIndex;
};

export const glyphCodes = (color: string, chars: string): GlyphCode[] =>
  [...chars].map((char) => glyphCode(color, char));

export const decodeGlyph = (code: GlyphCode): { colorIndex: number; charIndex: number } => ({
  colorIndex: Math.floor(code / GLYPH_CHARSET.length),
  charIndex: code % GLYPH_CHARSET.length,
});

export const paletteSnapshot = (): readonly string[] => paletteColors;

export const hexToRgb = (hex: string): RgbColor => {
  const parse = (offset: number): number => Number.parseInt(hex.slice(offset, offset + 2), 16);
  return [parse(1), parse(3), parse(5)];
};
