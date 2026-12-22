import { clamp, TAU } from '~/pond/core/math';
import type { Random } from '~/pond/core/random';
import type { Stage } from '~/pond/core/stage';

export interface Shoreline {
  topEdge(px: number): number;
  rightEdge(py: number): number;
  gap(px: number, py: number): number;
}

export const createShoreline = (stage: Stage, random: Random): Shoreline => {
  const [p0, p1, p2, p3] = Array.from({ length: 4 }, () => random.range(0, TAU)) as [
    number,
    number,
    number,
    number,
  ];
  const { width, height } = stage;

  const topEdge = (px: number): number => {
    const k = clamp(px / width, 0, 1);
    const ripple = 22 * Math.sin(px * 0.0065 + p0) + 10 * Math.sin(px * 0.021 + p1);
    return height * 0.2 * k ** 1.6 + ripple * k;
  };

  const rightEdge = (py: number): number => {
    const k = clamp(1 - py / height, 0, 1);
    const ripple = 20 * Math.sin(py * 0.008 + p2) + 9 * Math.sin(py * 0.025 + p3);
    return width - (width * 0.15 * k ** 1.6 + ripple * k);
  };

  return {
    topEdge,
    rightEdge,
    gap: (px, py) => Math.min(py - topEdge(px), rightEdge(py) - px),
  };
};
