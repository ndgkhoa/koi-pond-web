import { describe, expect, it } from 'vitest';
import { PondWorld } from '~/pond/app/pond-world';
import { createMotionPreference } from '~/pond/core/motion';
import { createRandom } from '~/pond/core/random';
import { CELL_HEIGHT, CELL_WIDTH, createStage } from '~/pond/core/stage';
import { MAX_FOOD_PELLETS } from '~/pond/effects/koi-food';
import { isOpenWater } from '~/pond/scenery/shore-map';
import { stoneGap } from '~/pond/scenery/shore-stones';

const simulate = (world: PondWorld, seconds: number, onStep?: (time: number) => void) => {
  const dt = 1 / 30;
  for (let time = 0; time < seconds; time += dt) {
    onStep?.(time);
    world.update(dt, time);
  }
};

describe('pond world simulation', () => {
  it.each([
    [1288, 710],
    [390, 844],
    [2560, 1440],
  ])('keeps every koi finite and on stage at %ix%i', (width, height) => {
    const stage = createStage(width, height);
    const world = new PondWorld(stage, createRandom(width), createMotionPreference(false), 0);
    simulate(world, 60, (time) => {
      if (Math.floor(time * 30) % 90 === 0) world.dropFood(width * 0.5, height * 0.6);
      if (Math.floor(time * 30) % 140 === 0) world.startle(width * 0.4, height * 0.5, time);
    });
    for (const koi of world.school) {
      for (const p of koi.body) {
        expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
        expect(p.x).toBeGreaterThan(-koi.length);
        expect(p.x).toBeLessThan(width + koi.length);
        expect(p.y).toBeLessThan(height + koi.length);
      }
    }
  });

  it('lets the school eat the food it is given', () => {
    const world = new PondWorld(
      createStage(1288, 710),
      createRandom(4),
      createMotionPreference(false),
      0,
    );
    world.dropFood(500, 450);
    expect(world.food.count).toBeGreaterThan(0);
    simulate(world, 40);
    expect(world.food.count).toBe(0);
  });

  it('ignores food thrown on the bank', () => {
    const stage = createStage(1288, 710);
    const world = new PondWorld(stage, createRandom(4), createMotionPreference(false), 0);
    world.dropFood(world.layout.shoreline.rightEdge(300) + 40, 300);
    expect(world.food.count).toBe(0);
    expect(world.ripples.active).toHaveLength(0);
  });

  it('keeps scattered pellets off the grass when feeding beside the bank', () => {
    const stage = createStage(1288, 710);
    const world = new PondWorld(stage, createRandom(4), createMotionPreference(false), 0);
    const x = 500;
    let y = world.layout.shoreline.topEdge(x);
    while (!isOpenWater(world.shore, stage, x, y)) y += CELL_HEIGHT;
    for (let k = 0; k < 5; k++) world.dropFood(x, y);
    expect(world.food.count).toBeGreaterThan(0);
    expect(world.food.count).toBeLessThan(30);
  });

  it('gives every koi a tail root at least one glyph cell wide on a desktop stage', () => {
    const stage = createStage(1288, 710);
    const world = new PondWorld(stage, createRandom(4), createMotionPreference(false), 0);
    for (const koi of world.school) expect(koi.widthAt(1) * 2).toBeGreaterThan(CELL_WIDTH);
  });

  it('caps the number of floating pellets', () => {
    const world = new PondWorld(
      createStage(1288, 710),
      createRandom(6),
      createMotionPreference(false),
      0,
    );
    for (let k = 0; k < 20; k++) world.dropFood(300 + k, 400);
    expect(world.food.count).toBe(MAX_FOOD_PELLETS);
  });

  it('drops petals from the canopy and ripples where they touch down', () => {
    const world = new PondWorld(
      createStage(1288, 710),
      createRandom(8),
      createMotionPreference(false),
      0,
    );
    let airborne = 0;
    let touchdowns = 0;
    let falling = new Set<object>();
    simulate(world, 120, () => {
      for (const petal of world.petals.all) {
        if (!falling.has(petal) || petal.fall) continue;
        touchdowns++;
        expect(world.ripples.active.some((r) => Math.hypot(r.x - petal.x, r.y - petal.y) < 1)).toBe(
          true,
        );
      }
      falling = new Set(world.petals.all.filter((petal) => petal.fall));
      airborne = Math.max(airborne, falling.size);
    });
    expect(airborne).toBeGreaterThan(0);
    expect(touchdowns).toBeGreaterThan(0);
  });

  it.each([
    [1440, 810],
    [390, 844],
  ])('lets petals fall at an even pace at %ix%i', (width, height) => {
    const world = new PondWorld(
      createStage(width, height),
      createRandom(8),
      createMotionPreference(false),
      0,
    );
    const starts: number[] = [];
    let falling = new Set<object>();
    let frame = 0;
    simulate(world, 180, () => {
      const now = world.petals.all.filter((petal) => petal.fall);
      if (now.some((petal) => !falling.has(petal))) starts.push(frame);
      falling = new Set(now);
      frame++;
    });
    const framesPerSecond = frame / 180;
    const gaps = starts.slice(1).map((start, i) => (start - (starts[i] ?? 0)) / framesPerSecond);
    expect((starts[0] ?? frame) / framesPerSecond).toBeLessThan(7);
    expect(Math.min(...gaps)).toBeGreaterThan(5);
    expect(Math.max(...gaps)).toBeLessThan(10);
  });

  it('never scatters petals on the stones or the basin', () => {
    for (let seed = 0; seed < 40; seed++) {
      const { petals, layout } = new PondWorld(
        createStage(1440, 810),
        createRandom(seed),
        createMotionPreference(false),
        0,
      );
      for (const petal of petals.all) {
        expect(stoneGap(layout.stones, petal.x, petal.y)).toBeGreaterThan(petal.r);
      }
    }
  });

  it('rests drifting petals against stones instead of sliding over them', () => {
    const world = new PondWorld(
      createStage(1288, 710),
      createRandom(8),
      createMotionPreference(false),
      0,
    );
    const { stones } = world.layout;
    let rested = 0;
    simulate(world, 600, () => {
      const afloat = world.petals.all.filter((petal) => !petal.fall);
      const docked = afloat.filter((petal) => petal.dockedUntil);
      const drifting = afloat.filter((petal) => !petal.dockedUntil);
      rested += docked.filter((petal) => stoneGap(stones, petal.x, petal.y) < 5).length;
      expect(drifting.every((petal) => stoneGap(stones, petal.x, petal.y) > 0)).toBe(true);
    });
    expect(rested).toBeGreaterThan(0);
  });

  it('fades a docked petal out before the canopy releases it again', () => {
    const world = new PondWorld(
      createStage(1288, 710),
      createRandom(8),
      createMotionPreference(false),
      0,
    );
    const fades = new Map<object, number>();
    let released = 0;
    simulate(world, 90, () => {
      for (const petal of world.petals.all) {
        const previous = fades.get(petal);
        if (petal.dockedUntil) fades.set(petal, petal.fade);
        else if (petal.fall && previous !== undefined) {
          expect(previous).toBeLessThan(0.05);
          fades.delete(petal);
          released++;
        }
      }
    });
    expect(released).toBeGreaterThan(0);
  });

  it('holds petals still when reduced motion is requested', () => {
    const world = new PondWorld(
      createStage(1288, 710),
      createRandom(8),
      createMotionPreference(true),
      0,
    );
    const before = world.petals.all.map((p) => [p.x, p.y]);
    simulate(world, 5);
    expect(world.petals.all.map((p) => [p.x, p.y])).toEqual(before);
  });
});
