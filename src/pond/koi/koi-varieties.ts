import type { Random } from '~/pond/core/random';

export type KoiInk = 'cream' | 'sumi' | 'beni' | 'gold';
export type KoiBase = Exclude<KoiInk, 'beni'>;
export type KoiVariety = 'kohaku' | 'sanke' | 'tancho' | 'showa' | 'yamabuki';

export interface BandMark {
  readonly type: 'band';
  readonly s0: number;
  readonly s1: number;
  readonly lat: number;
  readonly width: number;
  readonly ink: KoiInk;
}

export interface DotMark {
  readonly type: 'dot';
  readonly s: number;
  readonly lat: number;
  readonly size: number;
  readonly ink: KoiInk;
}

export type KoiMark = BandMark | DotMark;

export interface KoiPattern {
  readonly base: KoiBase;
  readonly marks: readonly KoiMark[];
}

export const KOI_LINEUP: readonly KoiVariety[] = [
  'kohaku',
  'showa',
  'sanke',
  'yamabuki',
  'kohaku',
  'tancho',
];

const band = (
  s0: number,
  s1: number,
  lat: number,
  width: number,
  ink: KoiInk = 'beni',
): BandMark => ({
  type: 'band',
  s0,
  s1,
  lat,
  width,
  ink,
});

const dot = (s: number, lat: number, size: number, ink: KoiInk): DotMark => ({
  type: 'dot',
  s,
  lat,
  size,
  ink,
});

const kohakuBands = (r: Random): BandMark[] => [
  band(0.03, r.range(0.12, 0.17), r.range(-0.15, 0.15), r.range(0.7, 0.95)),
  band(r.range(0.27, 0.33), r.range(0.42, 0.5), r.range(-0.35, 0.35), r.range(0.6, 0.9)),
  ...(r.chance(0.7)
    ? [band(r.range(0.6, 0.64), r.range(0.7, 0.78), r.range(-0.2, 0.2), r.range(0.5, 0.8))]
    : []),
];

const sumiSpots = (r: Random): DotMark[] =>
  Array.from({ length: 4 }, () =>
    dot(r.range(0.2, 0.75), r.range(-0.7, 0.7), r.range(0.22, 0.38), 'sumi'),
  );

const VARIETY_PATTERNS: Record<KoiVariety, (r: Random) => KoiPattern> = {
  kohaku: (r) => ({ base: 'cream', marks: kohakuBands(r) }),
  sanke: (r) => ({ base: 'cream', marks: [...kohakuBands(r), ...sumiSpots(r)] }),
  tancho: () => ({ base: 'cream', marks: [dot(0.1, 0, 0.55, 'beni')] }),
  showa: (r) => ({
    base: 'sumi',
    marks: [
      band(0.03, 0.2, 0, 0.9),
      band(r.range(0.3, 0.36), r.range(0.48, 0.56), r.range(-0.3, 0.3), 0.8, 'cream'),
      band(r.range(0.58, 0.62), 0.72, r.range(-0.2, 0.2), 0.7),
    ],
  }),
  yamabuki: () => ({ base: 'gold', marks: [] }),
};

export const createKoiPattern = (variety: KoiVariety, random: Random): KoiPattern =>
  VARIETY_PATTERNS[variety](random);
