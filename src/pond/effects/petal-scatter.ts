import { clamp, type Point, TAU } from '~/pond/core/math';
import type { Random } from '~/pond/core/random';
import type { PetalFall } from '~/pond/effects/petal-fall';
import { openWaterPoint, type PondLayout } from '~/pond/scenery/pond-layout';
import { stoneGap } from '~/pond/scenery/shore-stones';

export interface Petal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  r: number;
  drift: number;
  dockedUntil: number;
  height: number;
  fade: number;
  fall: PetalFall | null;
}

export const RESTING = Number.POSITIVE_INFINITY;

const STAGE_AREA_PER_CLUSTER = 58_000;
const MIN_CLUSTERS = 7;
const MAX_CLUSTERS = 28;

export const createPetal = (random: Random, x: number, y: number, dockedUntil: number): Petal => ({
  x,
  y,
  vx: 0,
  vy: 0,
  angle: random.range(0, TAU),
  spin: random.range(-0.6, 0.6),
  r: random.range(6, 10),
  drift: random.range(0, 10),
  dockedUntil,
  height: 0,
  fade: 1,
  fall: null,
});

const shorePoint = ({ stage, shoreline }: PondLayout, random: Random): Point => {
  if (random.chance(0.6)) {
    const x = stage.width * random.range(0.3, 0.95);
    return { x, y: shoreline.topEdge(x) + random.range(-2, 6) };
  }
  const y = stage.height * random.range(0.08, 0.75);
  return { x: shoreline.rightEdge(y) + random.range(-6, 2), y };
};

export const scatterPetals = (layout: PondLayout, random: Random): Petal[] => {
  const { width, height } = layout.stage;
  const petals: Petal[] = [];
  const clusters = clamp(
    Math.round((width * height) / STAGE_AREA_PER_CLUSTER),
    MIN_CLUSTERS,
    MAX_CLUSTERS,
  );
  for (let k = 0; k < clusters; k++) {
    const docked = k % 2 === 0;
    const center = docked ? shorePoint(layout, random) : openWaterPoint(layout, random);
    const count = Math.floor(random.range(1, docked ? 6 : 3));
    for (let j = 0; j < count; j++) {
      const x = center.x + random.range(-16, 16);
      const y = center.y + random.range(-6, 6);
      const petal = createPetal(random, x, y, docked ? RESTING : 0);
      if (stoneGap(layout.stones, x, y) > petal.r) petals.push(petal);
    }
  }
  return petals;
};
