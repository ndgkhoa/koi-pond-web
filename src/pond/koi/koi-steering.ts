import { clamp, distance, type Point } from '~/pond/core/math';
import type { Random } from '~/pond/core/random';
import type { FoodPellet } from '~/pond/effects/koi-food';
import { openWaterPoint, type PondLayout } from '~/pond/scenery/pond-layout';

export type SwimMode = 'flee' | 'food' | 'wander';

export interface SteeringTarget {
  x: number;
  y: number;
  readonly mode: SwimMode;
  readonly meal: FoodPellet | null;
}

export interface SchoolMate {
  readonly depth: number;
  readonly body: readonly Point[];
  readonly wander: Point;
}

const FLEE_REACH = 300;
const SEPARATION_GAIN = 5;
const STONE_PUSH_GAIN = 3;
const DEPTH_LAYER = 0.45;
const SPREAD_CANDIDATES = 16;

export const fleeTarget = (head: Point, threat: Point): SteeringTarget => {
  const a = Math.atan2(head.y - threat.y, head.x - threat.x);
  return {
    x: head.x + Math.cos(a) * FLEE_REACH,
    y: head.y + Math.sin(a) * FLEE_REACH,
    mode: 'flee',
    meal: null,
  };
};

const closestBodyOffset = (head: Point, body: readonly Point[]) => {
  let best = { dx: 0, dy: 0, d: Number.POSITIVE_INFINITY };
  for (let k = 0; k < body.length; k += 2) {
    const p = body[k];
    if (!p) continue;
    const dx = head.x - p.x;
    const dy = head.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < best.d) best = { dx, dy, d };
  }
  return best;
};

export const separate = (
  target: SteeringTarget,
  self: SchoolMate,
  school: readonly SchoolMate[],
  personalSpace: number,
): void => {
  const head = self.body[0];
  if (!head) return;
  for (const other of school) {
    if (other === self || Math.abs(other.depth - self.depth) > DEPTH_LAYER) continue;
    const { dx, dy, d } = closestBodyOffset(head, other.body);
    if (d > 0 && d < personalSpace) {
      target.x += (dx / d) * (personalSpace - d) * SEPARATION_GAIN;
      target.y += (dy / d) * (personalSpace - d) * SEPARATION_GAIN;
    }
  }
};

export const avoidStones = (
  target: SteeringTarget,
  head: Point,
  layout: PondLayout,
  bodyLength: number,
): void => {
  for (const s of layout.stones) {
    const ox = head.x - s.x;
    const oy = head.y - s.y;
    const d = Math.hypot(ox, oy);
    const reach = s.r + bodyLength * 0.35;
    if (d > 0 && d < reach) {
      target.x += (ox / d) * (reach - d) * STONE_PUSH_GAIN;
      target.y += (oy / d) * (reach - d) * STONE_PUSH_GAIN;
    }
  }
};

export const keepInsidePond = (
  target: SteeringTarget,
  layout: PondLayout,
  bodyLength: number,
): void => {
  const margin = bodyLength * 0.35 + 20;
  const { shoreline, stage } = layout;
  target.x = clamp(target.x, margin, shoreline.rightEdge(target.y) - margin);
  target.y = clamp(target.y, shoreline.topEdge(target.x) + margin, stage.height - margin);
};

export const spreadOutPoint = (
  self: SchoolMate,
  school: readonly SchoolMate[],
  layout: PondLayout,
  random: Random,
): Point => {
  let best = openWaterPoint(layout, random);
  let bestGap = -1;
  const others = school.filter((other) => other !== self);
  for (let k = 0; k < SPREAD_CANDIDATES; k++) {
    const candidate = openWaterPoint(layout, random, 0.12);
    let gap = Number.POSITIVE_INFINITY;
    for (const other of others) {
      const head = other.body[0] ?? candidate;
      const spacing =
        distance(head.x, head.y, candidate.x, candidate.y) +
        distance(other.wander.x, other.wander.y, candidate.x, candidate.y);
      gap = Math.min(gap, spacing);
    }
    if (gap > bestGap) {
      best = candidate;
      bestGap = gap;
    }
  }
  return best;
};
