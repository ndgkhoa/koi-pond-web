import { describe, expect, it } from 'vitest';
import { createRandom } from '~/pond/core/random';
import { cellCenterX, cellCenterY, createStage, type Stage } from '~/pond/core/stage';
import { BasinRipples } from '~/pond/effects/basin-ripples';
import { createPondLayout } from '~/pond/scenery/pond-layout';
import { canopyGlyph } from '~/pond/scenery/sakura-canopy';
import { buildShoreMap, isOpenWater } from '~/pond/scenery/shore-map';
import type { StoneBasin } from '~/pond/scenery/stone-basin';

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

describe('basin ripples', () => {
  const { basin } = createPondLayout(createStage(1440, 810), createRandom(1));

  it('spreads a ring outwards and then settles', () => {
    const ripples = new BasinRipples(basin, { reduced: false, scale: 1 });
    ripples.ring(1);
    expect(ripples.waveAt(0)).toBeGreaterThan(0.9);
    ripples.update(1);
    expect(ripples.waveAt(0.52)).toBeGreaterThan(ripples.waveAt(0));
    ripples.update(2);
    expect(ripples.waveAt(0.52)).toBe(0);
  });

  it('lights up while music plays and dims afterwards', () => {
    const ripples = new BasinRipples(basin, { reduced: false, scale: 1 });
    ripples.setState(true, false);
    for (let i = 0; i < 120; i++) ripples.update(1 / 60);
    expect(ripples.glow).toBeGreaterThan(0.95);
    ripples.setState(false, false);
    for (let i = 0; i < 120; i++) ripples.update(1 / 60);
    expect(ripples.glow).toBeLessThan(0.05);
  });

  it('shows one still ring instead of moving ones under reduced motion', () => {
    const ripples = new BasinRipples(basin, { reduced: true, scale: 1 });
    ripples.setState(true, false);
    ripples.ring(1);
    const before = ripples.waveAt(0.6);
    ripples.update(1);
    expect(before).toBeGreaterThan(0);
    expect(ripples.waveAt(0.6)).toBe(before);
    expect(ripples.waveAt(0)).toBe(0);
  });
});
