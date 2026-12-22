import { describe, expect, it } from 'vitest';
import { createRandom } from '~/pond/core/random';
import { createStage } from '~/pond/core/stage';
import {
  fleeTarget,
  keepInsidePond,
  type SchoolMate,
  type SteeringTarget,
  separate,
} from '~/pond/koi/koi-steering';
import { createPondLayout } from '~/pond/scenery/pond-layout';

const wanderTo = (x: number, y: number): SteeringTarget => ({ x, y, mode: 'wander', meal: null });

const mate = (x: number, y: number, depth = 0.2): SchoolMate => ({
  depth,
  body: Array.from({ length: 16 }, (_, k) => ({ x: x - k * 5, y })),
  wander: { x, y },
});

describe('koi steering', () => {
  const layout = createPondLayout(createStage(1288, 710), createRandom(9));

  it('clamps far-away targets back inside the pond without NaN', () => {
    for (const [x, y] of [
      [-4000, -4000],
      [9000, -50],
      [-10, 9000],
      [9000, 9000],
    ] as const) {
      const target = wanderTo(x, y);
      keepInsidePond(target, layout, 200);
      expect(Number.isFinite(target.x)).toBe(true);
      expect(Number.isFinite(target.y)).toBe(true);
      expect(target.y).toBeLessThan(layout.stage.height);
    }
  });

  it('flees directly away from the threat', () => {
    const target = fleeTarget({ x: 100, y: 100 }, { x: 50, y: 100 });
    expect(target.mode).toBe('flee');
    expect(target.x).toBeGreaterThan(100);
    expect(target.y).toBeCloseTo(100);
  });

  it('pushes the target away from a nearby koi on the same depth layer', () => {
    const self = mate(400, 300);
    const other = mate(440, 330);
    const target = wanderTo(400, 300);
    separate(target, self, [self, other], 120);
    expect(target.y).toBeLessThan(300);
  });

  it('ignores koi swimming on a different depth layer', () => {
    const self = mate(400, 300, 0);
    const deep = mate(440, 330, 0.8);
    const target = wanderTo(400, 300);
    separate(target, self, [self, deep], 120);
    expect(target).toMatchObject({ x: 400, y: 300 });
  });
});
