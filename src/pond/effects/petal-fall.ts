import { distance, type Point } from '~/pond/core/math';
import type { Random } from '~/pond/core/random';
import type { PondLayout } from '~/pond/scenery/pond-layout';
import { stoneGap } from '~/pond/scenery/shore-stones';

export interface PetalFall {
  readonly from: Point;
  readonly to: Point;
  readonly seconds: number;
  readonly sway: number;
  elapsed: number;
}

export interface FallingPose extends Point {
  readonly height: number;
}

const LANDING_ATTEMPTS = 20;
const LANDING_GAP = 24;
const STONE_CLEARANCE = 12;
const SWAY_TURNS = 1.5;

const landsOnWater = (layout: PondLayout, x: number, y: number): boolean => {
  const { stage, shoreline, stones, lilyPads } = layout;
  if (x < 0 || y > stage.height || shoreline.gap(x, y) < LANDING_GAP) return false;
  if (stoneGap(stones, x, y) < STONE_CLEARANCE) return false;
  return !lilyPads.some((pad) => distance(pad.x, pad.y, x, y) < pad.r);
};

export const createPetalFall = (layout: PondLayout, random: Random): PetalFall | null => {
  const { canopy } = layout;
  for (let attempt = 0; attempt < LANDING_ATTEMPTS; attempt++) {
    const angle = random.range(Math.PI * 0.5, Math.PI);
    const reach = canopy.r * random.range(0.7, 1.9);
    const to = { x: canopy.x + Math.cos(angle) * reach, y: canopy.y + Math.sin(angle) * reach };
    if (!landsOnWater(layout, to.x, to.y)) continue;
    const branch = canopy.r * random.range(0.5, 0.85);
    return {
      from: { x: canopy.x + Math.cos(angle) * branch, y: canopy.y + Math.sin(angle) * branch },
      to,
      seconds: random.range(3, 5.5),
      sway: random.range(-26, 26),
      elapsed: 0,
    };
  }
  return null;
};

export const fallingPose = (fall: PetalFall): FallingPose => {
  const t = Math.min(1, fall.elapsed / fall.seconds);
  const dx = fall.to.x - fall.from.x;
  const dy = fall.to.y - fall.from.y;
  const length = Math.max(1, Math.hypot(dx, dy));
  const sway = Math.sin(t * Math.PI * 2 * SWAY_TURNS) * (1 - t) * fall.sway;
  return {
    x: fall.from.x + dx * t - (dy / length) * sway,
    y: fall.from.y + dy * t + (dx / length) * sway,
    height: 1 - t,
  };
};
