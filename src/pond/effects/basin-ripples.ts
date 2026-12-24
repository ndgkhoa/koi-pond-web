import type { MotionPreference } from '~/pond/core/motion';
import type { BasinSurface } from '~/pond/scenery/basin-surface';
import type { StoneBasin } from '~/pond/scenery/stone-basin';

const RING_SECONDS = 1.8;
const RING_SPACING = 0.45;
const RING_POWER = 0.85;
const RING_WIDTH = 0.13;
const RING_OVERSHOOT = 1.15;
const GLOW_RATE = 4;
const HOVER_GLOW = 0.32;
const PLAYING_GLOW = 0.4;
const SWELL_AGE = 0.25;
const RESTING_RING = 0.6;

interface BasinState {
  readonly playing: boolean;
  readonly hovered: boolean;
}

export class BasinRipples implements BasinSurface {
  readonly basin: StoneBasin;
  readonly #motion: MotionPreference;
  readonly #rings: { age: number }[] = [];
  #glow = 0;
  #state: BasinState = { playing: false, hovered: false };

  constructor(basin: StoneBasin, motion: MotionPreference) {
    this.basin = basin;
    this.#motion = motion;
  }

  get glow(): number {
    return this.#glow;
  }

  setState(state: BasinState): void {
    this.#state = state;
  }

  ring(): void {
    if (this.#motion.reduced || (this.#rings.at(-1)?.age ?? 1) < RING_SPACING) return;
    this.#rings.push({ age: 0 });
  }

  update(dt: number): void {
    for (const ring of this.#rings) ring.age += dt / RING_SECONDS;
    while ((this.#rings[0]?.age ?? 0) >= 1) this.#rings.shift();
    const idle = this.#state.hovered ? HOVER_GLOW : 0;
    const goal = this.#state.playing ? PLAYING_GLOW : idle;
    this.#glow += (goal - this.#glow) * Math.min(1, dt * GLOW_RATE);
  }

  waveAt(reach: number): number {
    if (this.#motion.reduced) {
      return this.#state.playing && Math.abs(reach - RESTING_RING) < RING_WIDTH ? RESTING_RING : 0;
    }
    let wave = 0;
    for (const { age } of this.#rings) {
      const offset = (reach - age * RING_OVERSHOOT) / RING_WIDTH;
      wave = Math.max(
        wave,
        RING_POWER * Math.min(1, age / SWELL_AGE) * (1 - age * age) * Math.exp(-offset * offset),
      );
    }
    return wave;
  }
}
