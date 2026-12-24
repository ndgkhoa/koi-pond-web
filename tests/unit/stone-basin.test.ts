import { describe, expect, it } from 'vitest';
import { createRandom } from '~/pond/core/random';
import { cellCenterX, cellCenterY, createStage, type Stage } from '~/pond/core/stage';
import { BasinRipples } from '~/pond/effects/basin-ripples';
import { paintBasinSurface } from '~/pond/scenery/basin-surface';
import { createPondLayout } from '~/pond/scenery/pond-layout';
import { canopyGlyph } from '~/pond/scenery/sakura-canopy';
import { buildShoreMap, isOpenWater } from '~/pond/scenery/shore-map';
import { BASIN_WATER_CODE, type StoneBasin } from '~/pond/scenery/stone-basin';

const basinCells = (stage: Stage, basin: StoneBasin) =>
  Array.from({ length: stage.cols * stage.rows }, (_, i) => ({
    col: i % stage.cols,
    row: Math.floor(i / stage.cols),
  })).filter(({ col, row }) => {
    const onSpout = row === basin.row && col >= basin.footCol && col <= basin.mouthCol;
    return onSpout || Math.hypot(cellCenterX(col) - basin.x, cellCenterY(row) - basin.y) < basin.r;
  });

const SEEDS = Array.from({ length: 40 }, (_, seed) => seed);

describe.each([
  [1440, 810],
  [1920, 1080],
  [390, 844],
  [844, 390],
])('stone basin at %ix%i', (width, height) => {
  const stage = createStage(width, height);
  const layouts = SEEDS.map((seed) => createPondLayout(stage, createRandom(seed)));

  it('fits on screen together with its spout', () => {
    for (const { basin } of layouts) {
      expect(basin.y - basin.r).toBeGreaterThanOrEqual(0);
      expect(basin.x + basin.r).toBeLessThanOrEqual(width);
      expect(basin.footCol).toBeGreaterThanOrEqual(0);
    }
  });

  it('stays clear of lily pads', () => {
    for (const { basin, lilyPads } of layouts) {
      for (const pad of lilyPads) {
        expect(Math.hypot(pad.x - basin.x, pad.y - basin.y)).toBeGreaterThan(pad.r + basin.r);
      }
    }
  });

  it('is never covered by the sakura canopy', () => {
    for (const { basin, canopy } of layouts) {
      const covered = basinCells(stage, basin).filter(({ col, row }) =>
        canopyGlyph(canopy, col, row, cellCenterX(col), cellCenterY(row)),
      );
      expect(covered).toEqual([]);
    }
  });

  it('does not take food in its bowl', () => {
    const [layout] = layouts;
    if (!layout) throw new Error('No layout');
    const { basin } = layout;
    expect(isOpenWater(buildShoreMap(layout), stage, basin.x, basin.y)).toBe(false);
  });
});

describe('basin surface', () => {
  const stage = createStage(1440, 810);
  const layout = createPondLayout(stage, createRandom(1));
  const { basin } = layout;
  const center = basin.row * stage.cols + basin.col;

  const paint = (ripples: BasinRipples) => {
    const cells = buildShoreMap(layout).codes.slice();
    const glow = new Uint8ClampedArray(cells.length * 4);
    paintBasinSurface(ripples, stage, cells, glow);
    return { cells, glow };
  };

  it('repaints only the water in the bowl', () => {
    const { cells, glow } = paint(new BasinRipples(basin, { reduced: false, scale: 1 }));
    const { codes } = buildShoreMap(layout);
    for (const [i, code] of codes.entries()) {
      if (code === BASIN_WATER_CODE) continue;
      expect(cells[i]).toBe(code);
      expect(glow[i * 4]).toBe(0);
    }
    expect(glow[center * 4 + 1]).toBeGreaterThan(0);
  });

  it('brightens the water where a ring passes', () => {
    const ripples = new BasinRipples(basin, { reduced: false, scale: 1 });
    const still = paint(ripples);
    ripples.ring();
    ripples.update(0.2);
    const rippled = paint(ripples);
    const right = center + 1;
    expect(rippled.cells[right]).not.toBe(still.cells[right]);
    expect(rippled.glow[right * 4 + 1]).toBeGreaterThan(still.glow[right * 4 + 1] ?? 0);
  });
});

describe('basin ripples', () => {
  const { basin } = createPondLayout(createStage(1440, 810), createRandom(1));

  it('spreads a ring outwards and then settles', () => {
    const ripples = new BasinRipples(basin, { reduced: false, scale: 1 });
    ripples.ring();
    expect(ripples.waveAt(0)).toBe(0);
    ripples.update(1);
    expect(ripples.waveAt(0.52)).toBeGreaterThan(ripples.waveAt(0));
    ripples.update(2);
    expect(ripples.waveAt(0.52)).toBe(0);
  });

  it('keeps rings apart when notes come quickly', () => {
    const single = new BasinRipples(basin, { reduced: false, scale: 1 });
    const crowded = new BasinRipples(basin, { reduced: false, scale: 1 });
    single.ring();
    crowded.ring();
    for (const ripples of [single, crowded]) ripples.update(0.3);
    crowded.ring();
    for (const ripples of [single, crowded]) ripples.update(0.4);
    for (const reach of [0, 0.25, 0.5, 0.75]) {
      expect(crowded.waveAt(reach)).toBe(single.waveAt(reach));
    }
  });

  it('lights up while music plays and dims afterwards', () => {
    const ripples = new BasinRipples(basin, { reduced: false, scale: 1 });
    ripples.setState({ playing: true, hovered: false });
    for (let i = 0; i < 120; i++) ripples.update(1 / 60);
    expect(ripples.glow).toBeGreaterThan(0.35);
    ripples.setState({ playing: false, hovered: false });
    for (let i = 0; i < 120; i++) ripples.update(1 / 60);
    expect(ripples.glow).toBeLessThan(0.05);
  });

  it('shows one still ring instead of moving ones under reduced motion', () => {
    const ripples = new BasinRipples(basin, { reduced: true, scale: 1 });
    ripples.setState({ playing: true, hovered: false });
    ripples.ring();
    const before = ripples.waveAt(0.6);
    ripples.update(1);
    expect(before).toBeGreaterThan(0);
    expect(ripples.waveAt(0.6)).toBe(before);
    expect(ripples.waveAt(0)).toBe(0);
  });
});
