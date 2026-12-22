import { describe, expect, it } from 'vitest';
import {
  decodeGlyph,
  GLYPH_CHARSET,
  glyphCode,
  hexToRgb,
  paletteSnapshot,
} from '~/pond/render/glyph-palette';

describe('glyph palette', () => {
  it('round-trips a colour and character through a glyph code', () => {
    const code = glyphCode('#123456', '@');
    const { colorIndex, charIndex } = decodeGlyph(code);
    expect(paletteSnapshot()[colorIndex]).toBe('#123456');
    expect(GLYPH_CHARSET[charIndex]).toBe('@');
  });

  it('reuses the palette slot for a repeated colour', () => {
    expect(decodeGlyph(glyphCode('#abcdef', '.')).colorIndex).toBe(
      decodeGlyph(glyphCode('#abcdef', 'o')).colorIndex,
    );
  });

  it('rejects characters outside the charset', () => {
    expect(() => glyphCode('#000000', 'Z')).toThrow(/not in the charset/);
  });

  it('parses hex colours into rgb channels', () => {
    expect(hexToRgb('#ff8000')).toEqual([255, 128, 0]);
  });
});
