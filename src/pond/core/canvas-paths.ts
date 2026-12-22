import type { Point } from '~/pond/core/math';

const midpoint = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

export const traceSmoothClosed = (
  ctx: CanvasRenderingContext2D,
  points: readonly Point[],
): void => {
  const last = points.at(-1);
  const first = points[0];
  if (!(last && first)) return;
  const start = midpoint(last, first);
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  for (const [index, point] of points.entries()) {
    const next = points[(index + 1) % points.length] ?? first;
    const mid = midpoint(point, next);
    ctx.quadraticCurveTo(point.x, point.y, mid.x, mid.y);
  }
  ctx.closePath();
};

export const traceSmoothOpen = (ctx: CanvasRenderingContext2D, points: readonly Point[]): void => {
  const first = points[0];
  const last = points.at(-1);
  if (!(first && last)) return;
  ctx.beginPath();
  ctx.moveTo(first.x, first.y);
  for (let i = 1; i < points.length - 1; i++) {
    const point = points[i];
    const next = points[i + 1];
    if (!(point && next)) continue;
    const mid = midpoint(point, next);
    ctx.quadraticCurveTo(point.x, point.y, mid.x, mid.y);
  }
  ctx.lineTo(last.x, last.y);
};

export const withBlur = (ctx: CanvasRenderingContext2D, radius: number, draw: () => void): void => {
  ctx.save();
  ctx.filter = `blur(${radius}px)`;
  draw();
  ctx.restore();
};
