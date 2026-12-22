import { clamp, distance, type Point, TAU } from '~/pond/core/math';
import type { Random } from '~/pond/core/random';
import type { Ripple } from '~/pond/effects/water-ripples';
import { blossomInk } from '~/pond/render/ink-channels';
import { openWaterPoint, type PondLayout } from '~/pond/scenery/pond-layout';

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
}

const DOCK_GAP = 4;
const RIPPLE_BAND = 16;
const RIPPLE_PUSH = 140;
const PAD_LINGER_REACH = 14;

export class SakuraPetals {
  readonly #petals: Petal[] = [];
  readonly #layout: PondLayout;
  readonly #random: Random;

  constructor(layout: PondLayout, random: Random, startTime: number) {
    this.#layout = layout;
    this.#random = random;
    this.#scatter(startTime);
  }

  get all(): readonly Petal[] {
    return this.#petals;
  }

  update(dt: number, time: number, ripples: readonly Ripple[]): void {
    const windX = 7 * Math.cos(time * 0.035);
    const windY = 3 * Math.sin(time * 0.047) + 1.5;
    const { stage, shoreline } = this.#layout;
    for (const petal of this.#petals) {
      if (petal.dockedUntil) {
        if (time > petal.dockedUntil) this.#respawnUnderCanopy(petal);
        continue;
      }
      this.#pushByRipples(petal, dt, ripples);
      const gust = Math.sin(time * 0.4 + petal.drift) * 3;
      petal.vx += (windX + gust - petal.vx) * dt * 0.3;
      petal.vy += (windY - petal.vy) * dt * 0.3;
      this.#lingerNearPads(petal, dt);
      petal.spin *= 1 - dt * 0.2;
      petal.x += petal.vx * dt;
      petal.y += petal.vy * dt;
      petal.angle += petal.spin * dt;
      if (shoreline.gap(petal.x, petal.y) < DOCK_GAP) {
        petal.dockedUntil = time + this.#random.range(25, 60);
      } else if (petal.x < -20 || petal.y > stage.height + 20) {
        this.#respawnUnderCanopy(petal);
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = blossomInk(0.95);
    for (const petal of this.#petals) {
      ctx.beginPath();
      ctx.ellipse(petal.x, petal.y, petal.r, petal.r * 0.62, petal.angle, 0, TAU);
      ctx.fill();
    }
  }

  #scatter(startTime: number): void {
    const { width, height } = this.#layout.stage;
    const clusters = clamp(Math.round((width * height) / 58000), 7, 28);
    for (let k = 0; k < clusters; k++) {
      const docked = k % 2 === 0;
      const center = docked ? this.#shorePoint() : openWaterPoint(this.#layout, this.#random);
      const count = Math.floor(this.#random.range(1, docked ? 6 : 3));
      for (let j = 0; j < count; j++) {
        const x = center.x + this.#random.range(-16, 16);
        const y = center.y + this.#random.range(-6, 6);
        this.#petals.push(
          this.#newPetal(x, y, docked ? startTime + this.#random.range(10, 60) : 0),
        );
      }
    }
  }

  #shorePoint(): Point {
    const { stage, shoreline } = this.#layout;
    if (this.#random.chance(0.6)) {
      const x = stage.width * this.#random.range(0.3, 0.95);
      return { x, y: shoreline.topEdge(x) + this.#random.range(-2, 6) };
    }
    const y = stage.height * this.#random.range(0.08, 0.75);
    return { x: shoreline.rightEdge(y) + this.#random.range(-6, 2), y };
  }

  #newPetal(x: number, y: number, dockedUntil: number): Petal {
    const r = this.#random;
    return {
      x,
      y,
      vx: 0,
      vy: 0,
      angle: r.range(0, TAU),
      spin: r.range(-0.6, 0.6),
      r: r.range(6, 10),
      drift: r.range(0, 10),
      dockedUntil,
    };
  }

  #respawnUnderCanopy(petal: Petal): void {
    const { canopy, shoreline, stage } = this.#layout;
    for (let attempt = 0; attempt < 20; attempt++) {
      const a = this.#random.range(Math.PI * 0.5, Math.PI);
      const d = this.#random.range(0.55, 1.05) * canopy.r;
      const x = canopy.x + Math.cos(a) * d;
      const y = canopy.y + Math.sin(a) * d;
      if (shoreline.gap(x, y) > 10) {
        Object.assign(petal, this.#newPetal(x, y, 0));
        return;
      }
    }
    Object.assign(petal, this.#newPetal(stage.width * 0.6, stage.height * 0.4, 0));
  }

  #pushByRipples(petal: Petal, dt: number, ripples: readonly Ripple[]): void {
    for (const ripple of ripples) {
      if (ripple.radius <= 0) continue;
      const dx = petal.x - ripple.x;
      const dy = petal.y - ripple.y;
      const d = Math.hypot(dx, dy);
      if (d === 0 || Math.abs(d - ripple.radius) >= RIPPLE_BAND) continue;
      petal.vx += (dx / d) * RIPPLE_PUSH * ripple.life * dt;
      petal.vy += (dy / d) * RIPPLE_PUSH * ripple.life * dt;
      petal.spin += this.#random.range(-1, 1) * dt;
    }
  }

  #lingerNearPads(petal: Petal, dt: number): void {
    for (const pad of this.#layout.lilyPads) {
      if (distance(petal.x, petal.y, pad.x, pad.y) < pad.r + PAD_LINGER_REACH) {
        petal.vx *= 1 - dt * 1.5;
        petal.vy *= 1 - dt * 1.5;
      }
    }
  }
}
