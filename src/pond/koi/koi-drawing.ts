import { traceSmoothClosed, traceSmoothOpen, withBlur } from '~/pond/core/canvas-paths';
import { type Point, TAU } from '~/pond/core/math';
import type { KoiFish } from '~/pond/koi/koi-fish';
import { spineOffset, traceKoiTail } from '~/pond/koi/koi-outline';
import type { BandMark, DotMark, KoiBase, KoiInk } from '~/pond/koi/koi-varieties';
import { beniInk, creamInk, eraseInk, goldInk, sumiInk } from '~/pond/render/ink-channels';

const SKIN_INK: Record<KoiInk, string> = {
  cream: creamInk(0.82),
  sumi: sumiInk(0.95),
  beni: beniInk(0.85),
  gold: goldInk(0.86),
};

const FIN_INK: Record<KoiBase, string> = {
  cream: creamInk(0.5),
  sumi: sumiInk(0.55),
  gold: goldInk(0.55),
};

const FIN_SEGMENT = 3;
const SPINE_HIGHLIGHT = 'rgb(40,40,0)';

const SHADOW_NEAR_BED = 14;
const SHADOW_DEPTH_RANGE = 20;
const SHADOW_SLANT = 0.6;

export const drawKoiShadow = (ctx: CanvasRenderingContext2D, koi: KoiFish): void => {
  const offset = SHADOW_NEAR_BED + (1 - koi.depth) * SHADOW_DEPTH_RANGE;
  ctx.save();
  ctx.translate(offset * SHADOW_SLANT, offset);
  ctx.fillStyle = sumiInk(0.24 * (1 - koi.depth * 0.4));
  withBlur(ctx, 1, () => {
    traceSmoothClosed(ctx, koi.outline);
    ctx.fill();
    traceKoiTail(ctx, koi);
    ctx.fill();
  });
  ctx.restore();
};

const drawFins = (ctx: CanvasRenderingContext2D, koi: KoiFish): void => {
  const p = koi.body[FIN_SEGMENT];
  if (!p) return;
  const a = koi.dirs[FIN_SEGMENT] ?? 0;
  const w = koi.widthAt(FIN_SEGMENT / (koi.body.length - 1));
  const flap = Math.sin(koi.phase * 0.7) * 0.25;
  const fin = koi.length * 0.18;
  ctx.fillStyle = FIN_INK[koi.base];
  for (const side of [1, -1]) {
    const ang = a + Math.PI - side * (0.8 + flap);
    const cx = p.x + Math.cos(a + (side * Math.PI) / 2) * w * 0.8 + Math.cos(ang) * fin * 0.45;
    const cy = p.y + Math.sin(a + (side * Math.PI) / 2) * w * 0.8 + Math.sin(ang) * fin * 0.45;
    ctx.beginPath();
    ctx.ellipse(cx, cy, fin * 0.55, fin * 0.3, ang, 0, TAU);
    ctx.fill();
  }
  traceKoiTail(ctx, koi);
  ctx.fill();
};

const drawDot = (ctx: CanvasRenderingContext2D, koi: KoiFish, mark: DotMark): void => {
  const c = spineOffset(koi, mark.s, mark.lat);
  const rx = koi.halfWidth * mark.size * 1.2;
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, rx, koi.halfWidth * mark.size, c.dir, 0, TAU);
  ctx.fill();
};

const drawBand = (ctx: CanvasRenderingContext2D, koi: KoiFish, mark: BandMark): void => {
  const points: Point[] = Array.from({ length: 6 }, (_, k) => {
    const s = mark.s0 + ((mark.s1 - mark.s0) * k) / 5;
    return spineOffset(koi, s, mark.lat + Math.sin(k * 1.7 + mark.s0 * 20) * 0.25);
  });
  ctx.lineWidth = koi.halfWidth * mark.width * 1.25;
  traceSmoothOpen(ctx, points);
  ctx.stroke();
};

const drawMarks = (ctx: CanvasRenderingContext2D, koi: KoiFish): void => {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const mark of koi.marks) {
    ctx.fillStyle = SKIN_INK[mark.ink];
    ctx.strokeStyle = SKIN_INK[mark.ink];
    if (mark.type === 'dot') drawDot(ctx, koi, mark);
    else drawBand(ctx, koi, mark);
  }
};

const drawRoundShading = (ctx: CanvasRenderingContext2D, koi: KoiFish): void => {
  ctx.strokeStyle = eraseInk(0.3);
  ctx.lineWidth = koi.halfWidth * 0.7;
  withBlur(ctx, 2, () => {
    traceSmoothClosed(ctx, koi.outline);
    ctx.stroke();
  });
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = SPINE_HIGHLIGHT;
  ctx.lineWidth = koi.halfWidth * 0.8;
  ctx.lineCap = 'round';
  withBlur(ctx, 1, () => {
    traceSmoothOpen(ctx, koi.body.slice(0, koi.body.length - 4));
    ctx.stroke();
  });
  ctx.globalCompositeOperation = 'source-over';
};

const drawEyes = (ctx: CanvasRenderingContext2D, koi: KoiFish): void => {
  const p = koi.head;
  const a = koi.dirs[0] ?? 0;
  const w = koi.widthAt(0);
  const radius = Math.max(1.8, koi.halfWidth * 0.13);
  ctx.fillStyle = koi.base === 'sumi' ? creamInk(1) : sumiInk(1);
  for (const side of [1, -1]) {
    const x = p.x + Math.cos(a) * w * 0.35 - Math.sin(a) * w * 0.62 * side;
    const y = p.y + Math.sin(a) * w * 0.35 + Math.cos(a) * w * 0.62 * side;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
  }
};

export const drawKoi = (ctx: CanvasRenderingContext2D, koi: KoiFish): void => {
  ctx.save();
  ctx.globalAlpha = 1 - koi.depth * 0.3;
  drawFins(ctx, koi);
  ctx.fillStyle = SKIN_INK[koi.base];
  traceSmoothClosed(ctx, koi.outline);
  ctx.fill();
  ctx.save();
  traceSmoothClosed(ctx, koi.outline);
  ctx.clip();
  drawMarks(ctx, koi);
  drawRoundShading(ctx, koi);
  ctx.restore();
  drawEyes(ctx, koi);
  ctx.restore();
};
