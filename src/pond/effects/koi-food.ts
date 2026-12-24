import { distance, TAU } from '~/pond/core/math';
import type { Random } from '~/pond/core/random';
import type { WaterRipples } from '~/pond/effects/water-ripples';
import { goldInk } from '~/pond/render/ink-channels';

export interface FoodPellet {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

type WaterTest = (x: number, y: number) => boolean;

export const MAX_FOOD_PELLETS = 40;
const PELLETS_PER_DROP = 6;
const SCATTER_RADIUS = 22;
const SCATTER_SPEED = 6;
const WATER_DRAG = 0.8;
const PELLET_RADIUS = 3.4;
const DEFAULT_SCENT_RANGE = 700;

export class KoiFood {
  readonly #pellets: FoodPellet[] = [];
  readonly #ripples: WaterRipples;
  readonly #random: Random;
  readonly #isWater: WaterTest;

  constructor(ripples: WaterRipples, random: Random, isWater: WaterTest) {
    this.#ripples = ripples;
    this.#random = random;
    this.#isWater = isWater;
  }

  get count(): number {
    return this.#pellets.length;
  }

  drop(x: number, y: number): void {
    if (!this.#isWater(x, y)) return;
    this.#ripples.add(x, y);
    for (let k = 0; k < PELLETS_PER_DROP && this.#pellets.length < MAX_FOOD_PELLETS; k++) {
      const a = this.#random.range(0, TAU);
      const d = this.#random.range(0, SCATTER_RADIUS);
      const px = x + Math.cos(a) * d;
      const py = y + Math.sin(a) * d;
      if (!this.#isWater(px, py)) continue;
      this.#pellets.push({
        x: px,
        y: py,
        vx: Math.cos(a) * SCATTER_SPEED,
        vy: Math.sin(a) * SCATTER_SPEED,
      });
    }
  }

  nearest(x: number, y: number, range = DEFAULT_SCENT_RANGE): FoodPellet | null {
    let best: FoodPellet | null = null;
    let bestDistance = range;
    for (const pellet of this.#pellets) {
      const d = distance(pellet.x, pellet.y, x, y);
      if (d < bestDistance) {
        best = pellet;
        bestDistance = d;
      }
    }
    return best;
  }

  eat(pellet: FoodPellet): void {
    const index = this.#pellets.indexOf(pellet);
    if (index < 0) return;
    this.#pellets.splice(index, 1);
    this.#ripples.add(pellet.x, pellet.y, 0.5);
  }

  clear(): void {
    this.#pellets.length = 0;
  }

  update(dt: number): void {
    const drag = 1 - dt * WATER_DRAG;
    for (const pellet of this.#pellets) {
      pellet.x += pellet.vx * dt;
      pellet.y += pellet.vy * dt;
      pellet.vx *= drag;
      pellet.vy *= drag;
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = goldInk(0.95);
    for (const pellet of this.#pellets) {
      ctx.beginPath();
      ctx.arc(pellet.x, pellet.y, PELLET_RADIUS, 0, TAU);
      ctx.fill();
    }
  }
}
