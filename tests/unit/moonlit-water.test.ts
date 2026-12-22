import { describe, expect, it } from 'vitest';
import { createRandom } from '~/pond/core/random';
import { createStage } from '~/pond/core/stage';
import { decodeGlyph, EMPTY_GLYPH, GLYPH_CHARSET } from '~/pond/render/glyph-palette';
import {
  createMoonReflection,
  moonLight,
  waterCode,
  waterWave,
  writeWaterGlow,
} from '~/pond/scenery/moonlit-water';

describe('moonlit water', () => {
  const moon = createMoonReflection(createStage(1000, 600), createRandom(5));

  it('is brightest at the reflection centre and dark far away', () => {
    expect(moonLight(moon, moon.x, moon.y)).toBe(1);
    expect(moonLight(moon, moon.x + moon.rx * 2, moon.y)).toBe(0);
  });

  it('produces valid water glyphs across lit, dim and deep cells', () => {
    for (let col = 0; col < 40; col++) {
      const wave = waterWave(col, 3, 1.5);
      for (const [light, dim, level] of [
        [0, false, 0],
        [0.9, false, 0.1],
        [0.5, true, -0.2],
      ] as const) {
        const code = waterCode(col, 3, 1.5, wave, light, dim, level);
        expect(code).not.toBe(EMPTY_GLYPH);
        expect(decodeGlyph(code).charIndex).toBeLessThan(GLYPH_CHARSET.length);
      }
    }
  });

  it('writes glow into the rgb channels only', () => {
    const out = new Uint8ClampedArray(4).fill(255);
    writeWaterGlow(out, 0, 0.5, 0, 1);
    expect(out[3]).toBe(255);
    expect(out[0]).toBeLessThan(255);
  });
});
