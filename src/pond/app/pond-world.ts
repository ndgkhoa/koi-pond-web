import type { MotionPreference } from '~/pond/core/motion';
import type { Random } from '~/pond/core/random';
import type { Stage } from '~/pond/core/stage';
import { BasinRipples } from '~/pond/effects/basin-ripples';
import { Fireflies } from '~/pond/effects/fireflies';
import { KoiFood } from '~/pond/effects/koi-food';
import { SakuraPetals } from '~/pond/effects/sakura-petals';
import { WaterRipples } from '~/pond/effects/water-ripples';
import { drawKoi, drawKoiShadow } from '~/pond/koi/koi-drawing';
import { KoiFish, type SwimContext } from '~/pond/koi/koi-fish';
import { KOI_LINEUP } from '~/pond/koi/koi-varieties';
import { drawLilyPads } from '~/pond/scenery/lily-pads';
import { createPondLayout, type PondLayout } from '~/pond/scenery/pond-layout';
import { buildShoreMap, isOpenWater, type ShoreMap } from '~/pond/scenery/shore-map';

export class PondWorld {
  readonly layout: PondLayout;
  readonly shore: ShoreMap;
  readonly ripples: WaterRipples;
  readonly food: KoiFood;
  readonly petals: SakuraPetals;
  readonly fireflies: Fireflies;
  readonly basinRipples: BasinRipples;
  readonly school: readonly KoiFish[];
  readonly #swim: SwimContext;
  readonly #motion: MotionPreference;

  constructor(stage: Stage, random: Random, motion: MotionPreference, startTime: number) {
    this.#motion = motion;
    this.layout = createPondLayout(stage, random);
    this.shore = buildShoreMap(this.layout);
    this.ripples = new WaterRipples(motion);
    this.food = new KoiFood(this.ripples, random, (x, y) => isOpenWater(this.shore, stage, x, y));
    this.petals = new SakuraPetals(this.layout, random, this.ripples, startTime);
    this.basinRipples = new BasinRipples(this.layout.basin, motion);
    this.fireflies = new Fireflies(this.layout, random, motion);
    this.school = KOI_LINEUP.map((variety) => new KoiFish(variety, this.layout, random)).sort(
      (a, b) => b.depth - a.depth,
    );
    this.#swim = { layout: this.layout, food: this.food, random, motion, school: this.school };
  }

  update(dt: number, time: number): void {
    for (const koi of this.school) koi.update(dt, time, this.#swim);
    this.ripples.update(dt);
    this.food.update(dt);
    this.fireflies.update(time);
    this.basinRipples.update(dt);
    if (!this.#motion.reduced) this.petals.update(dt, time);
  }

  draw(ctx: CanvasRenderingContext2D, time: number): void {
    for (const koi of this.school) drawKoiShadow(ctx, koi);
    for (const koi of this.school) drawKoi(ctx, koi);
    this.food.draw(ctx);
    this.ripples.draw(ctx);
    drawLilyPads(ctx, this.layout.lilyPads, time, this.#motion.scale);
    this.petals.draw(ctx);
  }

  startle(x: number, y: number, time: number): void {
    for (const koi of this.school) koi.startle(x, y, time);
  }

  dropFood(x: number, y: number): void {
    this.food.drop(x, y);
  }
}
