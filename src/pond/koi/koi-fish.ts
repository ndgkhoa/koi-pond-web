import { clamp, distance, type Point, TAU, wrapAngle } from '~/pond/core/math';
import type { MotionPreference } from '~/pond/core/motion';
import type { Random } from '~/pond/core/random';
import type { KoiFood } from '~/pond/effects/koi-food';
import { traceKoiOutline } from '~/pond/koi/koi-outline';
import {
  avoidStones,
  fleeTarget,
  keepInsidePond,
  type SchoolMate,
  type SteeringTarget,
  type SwimMode,
  separate,
  spreadOutPoint,
} from '~/pond/koi/koi-steering';
import {
  createKoiPattern,
  type KoiBase,
  type KoiMark,
  type KoiVariety,
} from '~/pond/koi/koi-varieties';
import { openWaterPoint, type PondLayout } from '~/pond/scenery/pond-layout';

const KOI_SEGMENTS = 16;
const TAIL_ROOT_WIDTH = 0.42;
const MAX_BEND = 0.22;
const FLEE_SECONDS = 1.4;
const WANDER_ARRIVAL = 100;
const TURN_RATE: Record<SwimMode, number> = { flee: 4.2, food: 2.4, wander: 0.9 };

const cruiseSpeed = (mode: SwimMode, distanceToTarget: number): number => {
  if (mode === 'flee') return 260;
  return mode === 'food' ? clamp(distanceToTarget, 45, 150) : 30;
};

export interface SwimContext {
  readonly layout: PondLayout;
  readonly food: KoiFood;
  readonly random: Random;
  readonly motion: MotionPreference;
  readonly school: readonly KoiFish[];
}

export class KoiFish implements SchoolMate {
  readonly base: KoiBase;
  readonly marks: readonly KoiMark[];
  readonly length: number;
  readonly halfWidth: number;
  readonly depth: number;
  readonly #body: Point[];
  readonly #dirs: number[];
  #outline: Point[] = [];
  #wander: Point;
  #phase: number;
  #tailAngle: number;
  #heading: number;
  #speed = 30;
  #spacing: number;
  #flee: { x: number; y: number; until: number } | null = null;

  constructor(variety: KoiVariety, layout: PondLayout, random: Random) {
    const pattern = createKoiPattern(variety, random);
    this.base = pattern.base;
    this.marks = pattern.marks;
    this.length = clamp(layout.stage.shortSide * 0.29, 130, 275) * random.range(0.87, 1.13);
    this.halfWidth = this.length * 0.092;
    this.#spacing = (this.length * 0.78) / (KOI_SEGMENTS - 1);
    this.depth = random.range(0, 0.8);
    this.#heading = random.range(0, TAU);
    this.#phase = random.range(0, 10);
    this.#tailAngle = this.#heading + Math.PI;
    this.#wander = openWaterPoint(layout, random);
    const start = openWaterPoint(layout, random);
    this.#body = Array.from({ length: KOI_SEGMENTS }, (_, k) => ({
      x: start.x - Math.cos(this.#heading) * k * this.#spacing,
      y: start.y - Math.sin(this.#heading) * k * this.#spacing,
    }));
    this.#dirs = Array.from({ length: KOI_SEGMENTS }, () => this.#heading);
    this.#outline = traceKoiOutline(this);
  }

  get body(): readonly Point[] {
    return this.#body;
  }

  get dirs(): readonly number[] {
    return this.#dirs;
  }

  get outline(): readonly Point[] {
    return this.#outline;
  }

  get wander(): Point {
    return this.#wander;
  }

  get phase(): number {
    return this.#phase;
  }

  get tailAngle(): number {
    return this.#tailAngle;
  }

  get head(): Point {
    return this.#body[0] ?? { x: 0, y: 0 };
  }

  widthAt(t: number): number {
    const swell = Math.sin(Math.PI * Math.min(1, 0.2 + t * 0.82)) ** 0.6;
    return this.halfWidth * Math.max(TAIL_ROOT_WIDTH, swell) * (1 - 0.3 * t);
  }

  startle(x: number, y: number, time: number): void {
    if (distance(this.head.x, this.head.y, x, y) < this.length) {
      this.#flee = { x, y, until: time + FLEE_SECONDS };
    }
  }

  update(dt: number, time: number, ctx: SwimContext): void {
    const head = this.head;
    const target = this.#chooseTarget(time, ctx);
    if (
      target.meal &&
      distance(target.meal.x, target.meal.y, head.x, head.y) < this.halfWidth * 1.6
    ) {
      ctx.food.eat(target.meal);
    }
    const dist = distance(target.x, target.y, head.x, head.y);
    const turn = TURN_RATE[target.mode] * dt;
    const cruise = cruiseSpeed(target.mode, dist);
    const bearing = Math.atan2(target.y - head.y, target.x - head.x);
    this.#heading += clamp(wrapAngle(bearing - this.#heading), -turn, turn);
    const response = target.mode === 'flee' ? 5 : 1.2;
    this.#speed += (cruise * ctx.motion.scale - this.#speed) * Math.min(1, dt * response);
    this.#phase += dt * (1.8 + this.#speed * 0.035);
    this.#swim(dt);
  }

  #chooseTarget(time: number, ctx: SwimContext): SteeringTarget {
    const head = this.head;
    if (this.#flee && time < this.#flee.until)
      return this.#bounded(fleeTarget(head, this.#flee), ctx);
    this.#flee = null;
    const meal = ctx.food.nearest(head.x, head.y);
    if (!meal && distance(this.#wander.x, this.#wander.y, head.x, head.y) < WANDER_ARRIVAL) {
      this.#wander = spreadOutPoint(this, ctx.school, ctx.layout, ctx.random);
    }
    const goal = meal ?? this.#wander;
    const target: SteeringTarget = { x: goal.x, y: goal.y, mode: meal ? 'food' : 'wander', meal };
    separate(target, this, ctx.school, this.length * (meal ? 0.35 : 1.05));
    return this.#bounded(target, ctx);
  }

  #bounded(target: SteeringTarget, ctx: SwimContext): SteeringTarget {
    avoidStones(target, this.head, ctx.layout, this.length);
    keepInsidePond(target, ctx.layout, this.length);
    return target;
  }

  #swim(dt: number): void {
    const head = this.head;
    const swim = this.#heading + Math.sin(this.#phase) * 0.1;
    head.x += Math.cos(swim) * this.#speed * dt;
    head.y += Math.sin(swim) * this.#speed * dt;
    this.#dirs[0] = swim;
    for (let k = 1; k < KOI_SEGMENTS; k++) {
      const prev = this.#body[k - 1];
      const cur = this.#body[k];
      const prevDir = this.#dirs[k - 1] ?? swim;
      if (!(prev && cur)) continue;
      const pull = wrapAngle(Math.atan2(prev.y - cur.y, prev.x - cur.x) - prevDir);
      const dir = prevDir + clamp(pull, -MAX_BEND, MAX_BEND);
      cur.x = prev.x - Math.cos(dir) * this.#spacing;
      cur.y = prev.y - Math.sin(dir) * this.#spacing;
      this.#dirs[k] = dir;
    }
    const backDir = (this.#dirs[KOI_SEGMENTS - 1] ?? swim) + Math.PI;
    this.#tailAngle += wrapAngle(backDir - this.#tailAngle) * Math.min(1, dt * 5);
    this.#outline = traceKoiOutline(this);
  }
}
