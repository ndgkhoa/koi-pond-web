import { describe, expect, it } from 'vitest';
import { createRandom } from '~/pond/core/random';
import { createStage } from '~/pond/core/stage';
import { EMPTY_GLYPH } from '~/pond/render/glyph-palette';
import { createPondLayout, openWaterPoint } from '~/pond/scenery/pond-layout';
import { buildShoreMap } from '~/pond/scenery/shore-map';

describe('buildShoreMap', () => {
  const stage = createStage(1288, 710);
  const layout = createPondLayout(stage, createRandom(11));
  const map = buildShoreMap(layout);

  it('covers every cell of the stage', () => {
    expect(map.codes.length).toBe(stage.cols * stage.rows);
  });

  it('mixes shore cells with open water', () => {
    const shoreCells = map.codes.filter((code) => code !== EMPTY_GLYPH).length;
    expect(shoreCells).toBeGreaterThan(0);
    expect(shoreCells).toBeLessThan(map.codes.length / 2);
  });

  it('gives every water cell a finite, positive shade', () => {
    for (const [i, code] of map.codes.entries()) {
      if (code !== EMPTY_GLYPH) continue;
      expect(Number.isFinite(map.waterShade[i])).toBe(true);
      expect(map.waterShade[i]).toBeGreaterThan(0);
    }
  });

  it('builds the same pond from the same seed', () => {
    const again = buildShoreMap(createPondLayout(stage, createRandom(11)));
    expect(again.codes).toEqual(map.codes);
  });

  it('finds open water away from the shore', () => {
    const point = openWaterPoint(layout, createRandom(2));
    expect(layout.shoreline.gap(point.x, point.y)).toBeGreaterThan(0);
  });
});
