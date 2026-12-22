import { cellHash, clamp, TAU } from '~/pond/core/math';
import type { Random } from '~/pond/core/random';
import type { Stage } from '~/pond/core/stage';
import {
  BLOSSOM_TINT_CODES,
  BRANCH_CODES,
  CANOPY_SHADE_CODE,
  pickCode,
  ShoreGlow,
  type ShoreGlyph,
} from '~/pond/scenery/shore-palette';

interface Branch {
  readonly angle: number;
  readonly length: number;
  readonly bend: number;
  readonly glyph: number;
}

interface BlossomCluster {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly phase: number;
  readonly tint: number;
}

export interface SakuraCanopy {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly branches: readonly Branch[];
  readonly clusters: readonly BlossomCluster[];
}

const DIAGONAL_GLYPH = 3;
const LEVEL_GLYPH = 0;

export const createSakuraCanopy = (stage: Stage, random: Random): SakuraCanopy => {
  const x = stage.width + 10;
  const y = -10;
  const r = stage.shortSide * 0.42;
  const branches = [2.05, 2.45, 2.85].map((angle) => ({
    angle: angle + random.range(-0.1, 0.1),
    length: r * random.range(0.8, 1.05),
    bend: random.range(0, 6),
    glyph: angle < 2.75 ? DIAGONAL_GLYPH : LEVEL_GLYPH,
  }));
  const clusters = Array.from({ length: 9 }, () => {
    const a = random.range(Math.PI * 0.5, Math.PI);
    const d = r * Math.sqrt(random.range(0.02, 0.8));
    return {
      x: x + Math.cos(a) * d,
      y: y + Math.sin(a) * d,
      r: r * random.range(0.13, 0.24) * (1.2 - (d / r) * 0.5),
      phase: random.range(0, TAU),
      tint: random.int(BLOSSOM_TINT_CODES.length),
    };
  });
  return { x, y, r, branches, clusters };
};

const branchGlyph = (canopy: SakuraCanopy, px: number, py: number): ShoreGlyph | null => {
  const rx = px - canopy.x;
  const ry = py - canopy.y;
  for (const b of canopy.branches) {
    const along = rx * Math.cos(b.angle) + ry * Math.sin(b.angle);
    const across = -rx * Math.sin(b.angle) + ry * Math.cos(b.angle);
    const offset = across - Math.sin(along * 0.02 + b.bend) * 14;
    const thickness = 6 + (1 - along / b.length) * 6;
    if (along > 0 && along < b.length && Math.abs(offset) < thickness) {
      return { code: BRANCH_CODES[b.glyph] ?? 0, glow: ShoreGlow.branch };
    }
  }
  return null;
};

const closestCluster = (canopy: SakuraCanopy, px: number, py: number) => {
  let score = -1;
  let owner: BlossomCluster | undefined;
  for (const c of canopy.clusters) {
    const a = Math.atan2(py - c.y, px - c.x);
    const rim = c.r * (1 + 0.16 * Math.sin(a * 5 + c.phase) + 0.08 * Math.sin(a * 9 + c.phase));
    const candidate = 1 - Math.hypot(px - c.x, py - c.y) / rim;
    if (candidate > score) {
      score = candidate;
      owner = c;
    }
  }
  return { score, owner };
};

const blossomGlyph = (
  cluster: BlossomCluster,
  score: number,
  hashes: readonly [number, number],
  py: number,
): ShoreGlyph | null => {
  const [h, h2] = hashes;
  const tint = BLOSSOM_TINT_CODES[cluster.tint];
  if (!tint) return null;
  const lift = clamp(score - ((py - cluster.y) / cluster.r) * 0.35 + (h2 - 0.5) * 0.2, 0, 1);
  const fill = 0.3 + 0.55 * clamp(score, 0, 1);
  if (score > 0 && h < fill) {
    const level = Math.min(3, Math.floor(lift * 4 + 0.8));
    const glow = level === 3 ? ShoreGlow.blossom : ShoreGlow.shade;
    return { code: tint.stars[level] ?? 0, glow };
  }
  if (score > -0.05 && h < fill + 0.12) {
    return { code: pickCode(tint.flecks, h2), glow: ShoreGlow.shade };
  }
  return null;
};

export const canopyGlyph = (
  canopy: SakuraCanopy,
  col: number,
  row: number,
  px: number,
  py: number,
): ShoreGlyph | null => {
  const { score, owner } = closestCluster(canopy, px, py);
  if (score < -0.12 || !owner) {
    return score > -0.35 ? branchGlyph(canopy, px, py) : null;
  }
  const hashes = [cellHash(col, row), cellHash(col * 7 + 3, row * 11 + 5)] as const;
  const blossom = blossomGlyph(owner, score, hashes, py);
  if (blossom) return blossom;
  const branch = score < 0.35 ? branchGlyph(canopy, px, py) : null;
  return branch ?? { code: CANOPY_SHADE_CODE, glow: ShoreGlow.shade };
};
