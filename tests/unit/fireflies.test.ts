import { describe, expect, it } from 'vitest';
import { createMotionPreference } from '~/pond/core/motion';
import { createRandom } from '~/pond/core/random';
import { CELL_WIDTH, createStage } from '~/pond/core/stage';
import { Fireflies } from '~/pond/effects/fireflies';
import { paintLightSpots } from '~/pond/render/light-spots';
import { createPondLayout } from '~/pond/scenery/pond-layout';

const stage = createStage(1288, 710);
const fireflies = (reducedMotion: boolean) => {
  const random = createRandom(3);
  const layout = createPondLayout(stage, random);
  return new Fireflies(layout, random, createMotionPreference(reducedMotion));
};

describe('fireflies', () => {
  it('wander and blink within a valid brightness range', () => {
    const swarm = fireflies(false);
    const seen: number[] = [];
    for (let time = 0; time < 30; time += 0.1) {
      swarm.update(time);
      for (const light of swarm.lights) seen.push(light.brightness);
    }
    expect(Math.min(...seen)).toBe(0);
    expect(Math.max(...seen)).toBeGreaterThan(0.9);
    expect(Math.max(...seen)).toBeLessThanOrEqual(1);
  });

  it('glow steadily in place when reduced motion is requested', () => {
    const swarm = fireflies(true);
    const before = swarm.lights.map(({ x, y, brightness }) => ({ x, y, brightness }));
    swarm.update(12);
    expect(swarm.lights).toMatchObject(before);
  });
});

describe('light spots', () => {
  const paint = (x: number, y: number, brightness: number) => {
    const cells = new Uint16Array(stage.cols * stage.rows);
    const out = new Uint8ClampedArray(cells.length * 4);
    paintLightSpots([{ x, y, brightness }], stage, cells, out);
    return { litCells: cells.filter((code) => code > 0).length, glow: out.some((v) => v > 0) };
  };

  it('light one cell and its surroundings', () => {
    expect(paint(300, 200, 1)).toEqual({ litCells: 1, glow: true });
  });

  it('draw nothing when faint or off stage', () => {
    expect(paint(300, 200, 0.05)).toEqual({ litCells: 0, glow: false });
    expect(paint(-CELL_WIDTH, 200, 1)).toEqual({ litCells: 0, glow: false });
    expect(paint(300, stage.height + 40, 1)).toEqual({ litCells: 0, glow: false });
  });

  it('keep the halo inside the grid at the corners', () => {
    expect(paint(1, 1, 1)).toEqual({ litCells: 1, glow: true });
    expect(paint(stage.width - 1, stage.height - 1, 1)).toEqual({ litCells: 1, glow: true });
  });
});
