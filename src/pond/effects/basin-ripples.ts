import type { MotionPreference } from '~/pond/core/motion';
import type { BasinSurface } from '~/pond/scenery/basin-surface';
import type { StoneBasin } from '~/pond/scenery/stone-basin';

const RING_SECONDS = 2.2;
const RING_WIDTH = 0.13;
const RING_OVERSHOOT = 1.15;
const MAX_RINGS = 6;
const GLOW_RATE = 4;
const HOVER_GLOW = 0.45;
const RESTING_RING = 0.6;

export class BasinRipples implements BasinSurface {
  readonly basin: StoneBasin;
  readonly #motion: MotionPreference;
  readonly #rings: { age: number; power: number }[] = [];
  #glow = 0;
  #flowing = false;
  #hovered = false;

  constructor(basin: StoneBasin, motion: MotionPreference) {
    this.basin = basin;
    this.#motion = motion;
  }

  get glow(): number {
    return this.#glow;
  }

  get flowing(): boolean {
    return this.#flowing;
  }

  setState(flowing: boolean, hovered: boolean): void {
    this.#flowing = flowing;
    this.#hovered = hovered;
  }

  ring(power: number): void {
    if (this.#motion.reduced) return;
    this.#rings.push({ age: 0, power });
    if (this.#rings.length > MAX_RINGS) this.#rings.shift();
  }

  update(dt: number): void {
    for (const ring of this.#rings) ring.age += dt / RING_SECONDS;
    while ((this.#rings[0]?.age ?? 0) >= 1) this.#rings.shift();
    const idle = this.#hovered ? HOVER_GLOW : 0;
    const goal = this.#flowing ? 1 : idle;
    this.#glow += (goal - this.#glow) * Math.min(1, dt * GLOW_RATE);
  }

  waveAt(reach: number): number {
    if (this.#motion.reduced) {
      return this.#flowing && Math.abs(reach - RESTING_RING) < RING_WIDTH ? RESTING_RING : 0;
    }
    let wave = 0;
    for (const { age, power } of this.#rings) {
      const offset = (reach - age * RING_OVERSHOOT) / RING_WIDTH;
      wave = Math.max(wave, power * (1 - age) * Math.exp(-offset * offset));
    }
    return wave;
  }
}
