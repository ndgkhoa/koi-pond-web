import { withBlur } from '~/pond/core/canvas-paths';
import { clamp, distance, TAU } from '~/pond/core/math';
import type { Random } from '~/pond/core/random';
import type { Stage } from '~/pond/core/stage';
import { blossomInk, goldInk, mossInk, sumiInk } from '~/pond/render/ink-channels';
import type { Stone } from '~/pond/scenery/shore-stones';
import type { Shoreline } from '~/pond/scenery/shoreline';

export interface LilyPad {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly notch: number;
  readonly phase: number;
  readonly tone: number;
  readonly flower: boolean;
}

interface PadCluster {
  readonly cx: number;
  readonly cy: number;
  readonly count: number;
  readonly base: number;
}

const CLEAR_STONE_MARGIN = 14;
const STONE_OVERLAP = 0.6;
const NOTCH_HALF_ANGLE = 0.42;

const fitsCluster = (
  pads: readonly LilyPad[],
  shoreline: Shoreline,
  stones: readonly Stone[],
  candidate: { x: number; y: number; r: number },
): boolean => {
  const { x, y, r } = candidate;
  if (pads.some((p) => distance(p.x, p.y, x, y) < (p.r + r) * 1.02)) return false;
  if (shoreline.gap(x, y) < r + 12) return false;
  return !stones.some((s) => {
    const reach = s.keepsPadsClear ? r + CLEAR_STONE_MARGIN : r * STONE_OVERLAP;
    return distance(s.x, s.y, x, y) < s.r + reach;
  });
};

export const createLilyPads = (
  stage: Stage,
  shoreline: Shoreline,
  stones: readonly Stone[],
  random: Random,
): LilyPad[] => {
  const { width: w, height: h } = stage;
  const base = clamp(stage.shortSide * 0.11, 44, 100);
  const clusters: readonly PadCluster[] = [
    { cx: w * 0.56, cy: h * 0.4, count: 3, base: base * 0.85 },
    { cx: w * 0.22, cy: h * 0.8, count: 4, base: base * 0.9 },
    { cx: w * 0.8, cy: h * 0.86, count: 2, base: base * 0.65 },
  ];
  const pads: LilyPad[] = [];
  for (const cluster of clusters) {
    let placed = 0;
    for (let tries = 0; placed < cluster.count && tries < 150; tries++) {
      const r = cluster.base * random.range(0.55, 1.05);
      const a = random.range(0, TAU);
      const d = random.range(0, cluster.base * 1.9);
      const candidate = {
        x: cluster.cx + Math.cos(a) * d,
        y: cluster.cy + Math.sin(a) * d * 0.8,
        r,
      };
      if (!fitsCluster(pads, shoreline, stones, candidate)) continue;
      pads.push({
        ...candidate,
        notch: random.range(0, TAU),
        phase: random.range(0, 10),
        tone: random.range(0.75, 0.95),
        flower: placed === 0,
      });
      placed++;
    }
  }
  return pads;
};

const traceLilyPad = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  notch: number,
) => {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.arc(x, y, r, notch + NOTCH_HALF_ANGLE, notch - NOTCH_HALF_ANGLE + TAU);
  ctx.closePath();
};

const drawLotusRing = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  ring: { count: number; spin: number; shade: number },
) => {
  ctx.fillStyle = blossomInk(ring.shade);
  for (let k = 0; k < ring.count; k++) {
    const a = ring.spin + (k / ring.count) * TAU;
    ctx.beginPath();
    ctx.ellipse(
      x + Math.cos(a) * r * 0.55,
      y + Math.sin(a) * r * 0.55,
      r * 0.5,
      r * 0.17,
      a,
      0,
      TAU,
    );
    ctx.fill();
  }
};

const drawLotus = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  drawLotusRing(ctx, x, y, r, { count: 8, spin: 0, shade: 0.5 });
  drawLotusRing(ctx, x, y, r * 0.6, { count: 5, spin: 0.3, shade: 1 });
  ctx.fillStyle = goldInk(1);
  ctx.beginPath();
  ctx.arc(x, y, r * 0.2, 0, TAU);
  ctx.fill();
};

export const drawLilyPads = (
  ctx: CanvasRenderingContext2D,
  pads: readonly LilyPad[],
  time: number,
  motionScale: number,
): void => {
  for (const pad of pads) {
    const bob = Math.sin(time * 0.5 + pad.phase) * 1.5 * motionScale;
    const x = pad.x + bob;
    const y = pad.y + bob * 0.5;
    const notch = pad.notch + Math.sin(time * 0.25 + pad.phase) * 0.05;
    ctx.fillStyle = sumiInk(0.14);
    withBlur(ctx, 1, () => {
      traceLilyPad(ctx, x + 5, y + 7, pad.r, notch);
      ctx.fill();
    });
    ctx.fillStyle = mossInk(pad.tone * 0.38);
    traceLilyPad(ctx, x, y, pad.r, notch);
    ctx.fill();
    ctx.strokeStyle = mossInk(pad.tone * 0.92);
    ctx.lineWidth = Math.max(6, pad.r * 0.13);
    traceLilyPad(ctx, x, y, pad.r - ctx.lineWidth / 2, notch);
    ctx.stroke();
    if (pad.flower) {
      const fx = x - Math.cos(notch) * pad.r * 0.15;
      const fy = y - Math.sin(notch) * pad.r * 0.1;
      drawLotus(ctx, fx, fy, pad.r * 0.78);
    }
  }
};
