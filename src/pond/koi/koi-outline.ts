import type { Point } from '~/pond/core/math';

export interface KoiShape {
  readonly body: readonly Point[];
  readonly dirs: readonly number[];
  readonly halfWidth: number;
  readonly length: number;
  readonly tailAngle: number;
  readonly phase: number;
  widthAt(t: number): number;
}

export interface SpinePoint extends Point {
  readonly dir: number;
}

const TAIL_JOINT = 0.92;

export const traceKoiOutline = (koi: KoiShape): Point[] => {
  const n = koi.body.length;
  const head = koi.body[0];
  if (!head) return [];
  const left: Point[] = [];
  const right: Point[] = [];
  for (const [i, p] of koi.body.entries()) {
    const a = koi.dirs[i] ?? 0;
    const w = koi.widthAt(i / (n - 1));
    const nx = -Math.sin(a);
    const ny = Math.cos(a);
    left.push({ x: p.x + nx * w, y: p.y + ny * w });
    right.push({ x: p.x - nx * w, y: p.y - ny * w });
  }
  const a0 = koi.dirs[0] ?? 0;
  const w0 = koi.widthAt(0);
  const around = (da: number, k: number): Point => ({
    x: head.x + Math.cos(a0 + da) * w0 * k,
    y: head.y + Math.sin(a0 + da) * w0 * k,
  });
  return [around(0, 1.15), around(0.8, 1), ...left, ...right.reverse(), around(-0.8, 1)];
};

export const spineOffset = (koi: KoiShape, s: number, lateral: number): SpinePoint => {
  const last = koi.body.length - 1;
  const f = s * last;
  const i = Math.max(0, Math.min(last - 1, Math.floor(f)));
  const t = f - i;
  const a = koi.body[i] ?? { x: 0, y: 0 };
  const b = koi.body[i + 1] ?? a;
  const dir = koi.dirs[i] ?? 0;
  const w = koi.widthAt(s) * lateral;
  return {
    x: a.x + (b.x - a.x) * t - Math.sin(dir) * w,
    y: a.y + (b.y - a.y) * t + Math.cos(dir) * w,
    dir,
  };
};

export const traceKoiTail = (ctx: CanvasRenderingContext2D, koi: KoiShape): void => {
  const root = koi.body.at(-1);
  if (!root) return;
  const joint = spineOffset(koi, TAIL_JOINT, 0);
  const left = spineOffset(koi, TAIL_JOINT, 1);
  const right = spineOffset(koi, TAIL_JOINT, -1);
  const a = koi.tailAngle + Math.sin(koi.phase) * 0.3;
  const reach = koi.length * 0.32;
  const at = (da: number, k: number): Point => ({
    x: root.x + Math.cos(a + da) * reach * k,
    y: root.y + Math.sin(a + da) * reach * k,
  });
  const l = at(0.5, 1);
  const r = at(-0.5, 1);
  const notch = at(0, 0.6);
  const lo = at(0.42, 0.55);
  const lc = at(0.22, 0.85);
  const rc = at(-0.22, 0.85);
  const ro = at(-0.42, 0.55);
  ctx.beginPath();
  ctx.moveTo(joint.x, joint.y);
  ctx.lineTo(right.x, right.y);
  ctx.quadraticCurveTo(lo.x, lo.y, l.x, l.y);
  ctx.quadraticCurveTo(lc.x, lc.y, notch.x, notch.y);
  ctx.quadraticCurveTo(rc.x, rc.y, r.x, r.y);
  ctx.quadraticCurveTo(ro.x, ro.y, left.x, left.y);
  ctx.closePath();
};
