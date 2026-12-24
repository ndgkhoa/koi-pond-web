import { distance, type Point, TAU } from '~/pond/core/math';
import type { Random } from '~/pond/core/random';
import type { Stage } from '~/pond/core/stage';
import { type BedHollow, createBedHollows } from '~/pond/scenery/land-and-depth';
import { createLilyPads, type LilyPad } from '~/pond/scenery/lily-pads';
import { createMoonReflection, type MoonReflection } from '~/pond/scenery/moonlit-water';
import { createSakuraCanopy, type SakuraCanopy } from '~/pond/scenery/sakura-canopy';
import { createShoreStones, type Stone } from '~/pond/scenery/shore-stones';
import { createShoreline, type Shoreline } from '~/pond/scenery/shoreline';
import { createStoneBasin, type StoneBasin } from '~/pond/scenery/stone-basin';

export interface PondLayout {
  readonly stage: Stage;
  readonly shoreline: Shoreline;
  readonly moon: MoonReflection;
  readonly canopy: SakuraCanopy;
  readonly basin: StoneBasin;
  readonly stones: readonly Stone[];
  readonly hollows: readonly BedHollow[];
  readonly lilyPads: readonly LilyPad[];
  readonly tuftPhase: readonly [number, number];
}

export const createPondLayout = (stage: Stage, random: Random): PondLayout => {
  const shoreline = createShoreline(stage, random);
  const moon = createMoonReflection(stage, random);
  const canopy = createSakuraCanopy(stage, random);
  const basin = createStoneBasin(stage, shoreline, canopy.x - canopy.r, random);
  const stones = [basin, ...createShoreStones(stage, shoreline, basin, random)];
  const hollows = createBedHollows(stage, shoreline, random);
  const lilyPads = createLilyPads(stage, shoreline, stones, basin, random);
  const tuftPhase = [random.range(0, TAU), random.range(0, TAU)] as const;
  return { stage, shoreline, moon, canopy, basin, stones, hollows, lilyPads, tuftPhase };
};

const OPEN_WATER_GAP = 90;
const STONE_CLEARANCE = 60;

export const openWaterPoint = (layout: PondLayout, random: Random, margin = 0.1): Point => {
  const { width, height } = layout.stage;
  for (let attempt = 0; attempt < 40; attempt++) {
    const x = width * random.range(margin, 1 - margin);
    const y = height * random.range(margin, 1 - margin);
    const nearStone = layout.stones.some((s) => distance(s.x, s.y, x, y) < s.r + STONE_CLEARANCE);
    if (layout.shoreline.gap(x, y) > OPEN_WATER_GAP && !nearStone) return { x, y };
  }
  return { x: width / 2, y: height / 2 };
};
