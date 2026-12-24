import { describe, expect, it } from 'vitest';
import { createRandom } from '~/pond/core/random';
import { cellCenterX, cellCenterY, createStage } from '~/pond/core/stage';
import { EMPTY_GLYPH } from '~/pond/render/glyph-palette';
import { createPondLayout, openWaterPoint } from '~/pond/scenery/pond-layout';
import { buildShoreMap, isOpenWater } from '~/pond/scenery/shore-map';

describe('shore map', () => {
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

  it('keeps water lively at the bank and calms it offshore', () => {
    for (const [i, calm] of map.waterCalm.entries()) {
      if (map.codes[i] !== EMPTY_GLYPH) continue;
      const px = cellCenterX(i % stage.cols);
      const py = cellCenterY(Math.floor(i / stage.cols));
      const gap = layout.shoreline.gap(px, py);
      if (gap < 40) expect(calm).toBe(0);
      if (gap > 170) expect(calm).toBeGreaterThan(0);
    }
  });

  it('tells open water apart from the bank, stones and points off stage', () => {
    const water = openWaterPoint(layout, createRandom(2));
    const stone = layout.stones[0];
    expect(isOpenWater(map, stage, water.x, water.y)).toBe(true);
    expect(isOpenWater(map, stage, stone?.x ?? 0, stone?.y ?? 0)).toBe(false);
    expect(isOpenWater(map, stage, layout.shoreline.rightEdge(300) + 30, 300)).toBe(false);
    expect(isOpenWater(map, stage, -1, 300)).toBe(false);
    expect(isOpenWater(map, stage, 300, stage.height + 50)).toBe(false);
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
