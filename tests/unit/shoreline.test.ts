import { describe, expect, it } from 'vitest';
import { createRandom } from '~/pond/core/random';
import { createStage } from '~/pond/core/stage';
import { createShoreline } from '~/pond/scenery/shoreline';

describe('createShoreline', () => {
  const stage = createStage(1288, 710);
  const shoreline = createShoreline(stage, createRandom(3));

  it('stays finite for coordinates far outside the stage', () => {
    for (const v of [-5000, -1, 0, 640, 1288, 1289, 9000]) {
      expect(Number.isFinite(shoreline.topEdge(v))).toBe(true);
      expect(Number.isFinite(shoreline.rightEdge(v))).toBe(true);
      expect(Number.isFinite(shoreline.gap(v, v))).toBe(true);
    }
  });

  it('treats the pond centre as water and the top-right corner as land', () => {
    expect(shoreline.gap(stage.width * 0.4, stage.height * 0.6)).toBeGreaterThan(0);
    expect(shoreline.gap(stage.width - 2, 2)).toBeLessThan(0);
  });
});
