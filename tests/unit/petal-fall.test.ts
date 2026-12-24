import { describe, expect, it } from 'vitest';
import { distance } from '~/pond/core/math';
import { createRandom } from '~/pond/core/random';
import { createStage } from '~/pond/core/stage';
import { createPetalFall, fallingPose } from '~/pond/effects/petal-fall';
import { createPondLayout } from '~/pond/scenery/pond-layout';
import { stoneGap } from '~/pond/scenery/shore-stones';

describe('petal fall', () => {
  it.each([
    [1288, 710],
    [390, 844],
  ])('lands on open water, clear of stones and pads at %ix%i', (width, height) => {
    const random = createRandom(width);
    const layout = createPondLayout(createStage(width, height), random);
    let landings = 0;
    for (let k = 0; k < 200; k++) {
      const fall = createPetalFall(layout, random);
      if (!fall) continue;
      landings++;
      expect(layout.shoreline.gap(fall.to.x, fall.to.y)).toBeGreaterThan(0);
      expect(stoneGap(layout.stones, fall.to.x, fall.to.y)).toBeGreaterThan(0);
      for (const pad of layout.lilyPads) {
        expect(distance(pad.x, pad.y, fall.to.x, fall.to.y)).toBeGreaterThanOrEqual(pad.r);
      }
    }
    expect(landings).toBeGreaterThan(150);
  });

  it('starts at the branch, sinks steadily and ends on the landing point', () => {
    const fall = { from: { x: 0, y: 0 }, to: { x: 60, y: 80 }, seconds: 4, sway: 20, elapsed: 0 };
    expect(fallingPose(fall)).toMatchObject({ x: 0, y: 0, height: 1 });
    fall.elapsed = 1;
    expect(fallingPose(fall).height).toBeCloseTo(0.75);
    fall.elapsed = 9;
    const landed = fallingPose(fall);
    expect(landed.height).toBe(0);
    expect(landed.x).toBeCloseTo(60);
    expect(landed.y).toBeCloseTo(80);
  });
});
