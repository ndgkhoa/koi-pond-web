import { clamp, TAU } from '~/pond/core/math';
import type { MotionPreference } from '~/pond/core/motion';
import type { Random } from '~/pond/core/random';
import type { LightSpot } from '~/pond/render/light-spots';
import type { PondLayout } from '~/pond/scenery/pond-layout';

interface Firefly extends LightSpot {
  readonly homeX: number;
  readonly homeY: number;
  readonly phase: number;
  readonly pace: number;
}

const STAGE_AREA_PER_FIREFLY = 250_000;
const MIN_FIREFLIES = 3;
const MAX_FIREFLIES = 5;
const RESTING_BRIGHTNESS = 0.7;

const bankPoint = (layout: PondLayout, random: Random, topBank: boolean) => {
  const { stage, shoreline } = layout;
  const inland = random.range(6, 34);
  if (topBank) {
    const x = stage.width * random.range(0.4, 0.8);
    return { x, y: Math.max(12, shoreline.topEdge(x) - inland) };
  }
  const y = stage.height * random.range(0.45, 0.85);
  return { x: Math.min(stage.width - 12, shoreline.rightEdge(y) + inland), y };
};

export class Fireflies {
  readonly #fireflies: readonly Firefly[];
  readonly #motion: MotionPreference;

  constructor(layout: PondLayout, random: Random, motion: MotionPreference) {
    const { width, height } = layout.stage;
    const count = clamp(
      Math.round((width * height) / STAGE_AREA_PER_FIREFLY),
      MIN_FIREFLIES,
      MAX_FIREFLIES,
    );
    this.#motion = motion;
    this.#fireflies = Array.from({ length: count }, (_, k) => {
      const home = bankPoint(layout, random, k % 2 === 0);
      return {
        ...home,
        homeX: home.x,
        homeY: home.y,
        phase: random.range(0, TAU),
        pace: random.range(0.8, 1.2),
        brightness: RESTING_BRIGHTNESS,
      };
    });
  }

  get lights(): readonly LightSpot[] {
    return this.#fireflies;
  }

  update(time: number): void {
    if (this.#motion.reduced) return;
    for (const fly of this.#fireflies) {
      const t = time * fly.pace + fly.phase;
      fly.x = fly.homeX + Math.sin(t * 0.31) * 46 + Math.sin(t * 0.83) * 14;
      fly.y = fly.homeY + Math.sin(t * 0.43 + 1) * 24 + Math.sin(t * 0.97) * 8;
      fly.brightness = Math.max(0, Math.sin(t * 1.1)) ** 1.5;
    }
  }
}
