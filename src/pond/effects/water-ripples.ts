import { TAU } from '~/pond/core/math';
import type { MotionPreference } from '~/pond/core/motion';
import { glintInk } from '~/pond/render/ink-channels';

export interface Ripple {
  readonly x: number;
  readonly y: number;
  radius: number;
  life: number;
}

const RIPPLE_SPEED = 40;
const RIPPLE_FADE = 0.42;
const RIPPLE_LINE_WIDTH = 5;
const ECHO_DELAY_RADIUS = -14;

export class WaterRipples {
  readonly #ripples: Ripple[] = [];
  readonly #motion: MotionPreference;

  constructor(motion: MotionPreference) {
    this.#motion = motion;
  }

  get active(): readonly Ripple[] {
    return this.#ripples;
  }

  add(x: number, y: number, strength = 1): void {
    this.#ripples.push({ x, y, radius: 3, life: strength * this.#motion.scale });
    if (!this.#motion.reduced) {
      this.#ripples.push({ x, y, radius: ECHO_DELAY_RADIUS, life: strength * 0.7 });
    }
  }

  update(dt: number): void {
    for (let i = this.#ripples.length - 1; i >= 0; i--) {
      const ripple = this.#ripples[i];
      if (!ripple) continue;
      ripple.radius += RIPPLE_SPEED * dt;
      ripple.life -= dt * RIPPLE_FADE;
      if (ripple.life <= 0) this.#ripples.splice(i, 1);
    }
  }

  clear(): void {
    this.#ripples.length = 0;
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.lineWidth = RIPPLE_LINE_WIDTH;
    for (const ripple of this.#ripples) {
      if (ripple.radius <= 0) continue;
      ctx.strokeStyle = glintInk(0.4 + 0.6 * ripple.life);
      ctx.beginPath();
      ctx.arc(ripple.x, ripple.y, ripple.radius, 0, TAU);
      ctx.stroke();
    }
  }
}
