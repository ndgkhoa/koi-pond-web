import { clamp, distance, TAU } from '~/pond/core/math';
import type { Random } from '~/pond/core/random';
import { createPetalFall, fallingPose, type PetalFall } from '~/pond/effects/petal-fall';
import { createPetal, type Petal, RESTING, scatterPetals } from '~/pond/effects/petal-scatter';
import type { WaterRipples } from '~/pond/effects/water-ripples';
import { blossomInk } from '~/pond/render/ink-channels';
import { openWaterPoint, type PondLayout } from '~/pond/scenery/pond-layout';
import { stoneGap } from '~/pond/scenery/shore-stones';

const DOCK_GAP = 4;
const EXIT_MARGIN = 20;
const RIPPLE_BAND = 16;
const RIPPLE_PUSH = 140;
const PAD_LINGER_REACH = 14;
const DOCK_FADE_SECONDS = 2.5;
const FALL_INTERVAL = [6, 8] as const;
const TOUCHDOWN_RIPPLE = 0.45;
const AIRBORNE_GROWTH = 0.6;
const AIRBORNE_SPIN = 1.4;

export class SakuraPetals {
  readonly #petals: Petal[];
  readonly #layout: PondLayout;
  readonly #random: Random;
  readonly #ripples: WaterRipples;
  #nextFall: number;

  constructor(layout: PondLayout, random: Random, ripples: WaterRipples, startTime: number) {
    this.#layout = layout;
    this.#random = random;
    this.#ripples = ripples;
    this.#nextFall = startTime + random.range(1, 3);
    this.#petals = scatterPetals(layout, random);
  }

  get all(): readonly Petal[] {
    return this.#petals;
  }

  update(dt: number, time: number): void {
    this.#pickNextFall(time);
    const windX = 7 * Math.cos(time * 0.035);
    const windY = 3 * Math.sin(time * 0.047) + 1.5;
    const { stage, shoreline, stones } = this.#layout;
    for (const petal of this.#petals) {
      if (petal.fall) {
        this.#descend(petal, petal.fall, dt);
        continue;
      }
      if (petal.dockedUntil) {
        petal.fade = clamp((petal.dockedUntil - time) / DOCK_FADE_SECONDS, 0, 1);
        if (petal.fade === 0) this.#releaseFromCanopy(petal);
        continue;
      }
      this.#pushByRipples(petal, dt);
      const gust = Math.sin(time * 0.4 + petal.drift) * 3;
      petal.vx += (windX + gust - petal.vx) * dt * 0.3;
      petal.vy += (windY - petal.vy) * dt * 0.3;
      this.#lingerNearPads(petal, dt);
      petal.spin *= 1 - dt * 0.2;
      petal.x += petal.vx * dt;
      petal.y += petal.vy * dt;
      petal.angle += petal.spin * dt;
      const bankGap = shoreline.gap(petal.x, petal.y);
      const ashore = Math.min(bankGap, stoneGap(stones, petal.x, petal.y)) < DOCK_GAP;
      const drifted = petal.x < -EXIT_MARGIN || petal.y > stage.height + EXIT_MARGIN;
      if (ashore || drifted) petal.dockedUntil = RESTING;
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = blossomInk(0.95);
    for (const petal of this.#petals) {
      ctx.beginPath();
      const r = petal.r * petal.fade * (1 + petal.height * AIRBORNE_GROWTH);
      ctx.ellipse(petal.x, petal.y, r, r * 0.62, petal.angle, 0, TAU);
      ctx.fill();
    }
  }

  #pickNextFall(time: number): void {
    if (time < this.#nextFall) return;
    const resting = this.#petals.filter((petal) => petal.dockedUntil === RESTING);
    const petal =
      resting[Math.floor(this.#random.range(0, resting.length))] ??
      this.#petals.find((afloat) => !(afloat.fall || afloat.dockedUntil));
    if (!petal) return;
    this.#petals.push(...this.#petals.splice(this.#petals.indexOf(petal), 1));
    petal.dockedUntil = time + DOCK_FADE_SECONDS;
    this.#nextFall = time + this.#random.range(...FALL_INTERVAL);
  }

  #releaseFromCanopy(petal: Petal): void {
    const fall = createPetalFall(this.#layout, this.#random);
    const start = fall?.from ?? openWaterPoint(this.#layout, this.#random);
    Object.assign(petal, createPetal(this.#random, start.x, start.y, 0), {
      fall,
      height: fall ? 1 : 0,
    });
  }

  #descend(petal: Petal, fall: PetalFall, dt: number): void {
    fall.elapsed += dt;
    Object.assign(petal, fallingPose(fall));
    petal.angle += petal.spin * AIRBORNE_SPIN * dt;
    if (petal.height > 0) return;
    petal.fall = null;
    this.#ripples.add(petal.x, petal.y, TOUCHDOWN_RIPPLE);
  }

  #pushByRipples(petal: Petal, dt: number): void {
    for (const ripple of this.#ripples.active) {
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
