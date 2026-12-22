import { type GlyphCode, glyphCode, glyphCodes, hexToRgb } from '~/pond/render/glyph-palette';

export const ShoreGlow = {
  moss: 0,
  blossom: 1,
  branch: 2,
  ground: 3,
  shade: 4,
} as const;

type ShoreGlowKind = (typeof ShoreGlow)[keyof typeof ShoreGlow];

export const SHORE_GLOW_TONES = ['#2c4a2a', '#4a2636', '#2e2219', '#26361f', '#1b1a15'].map(
  hexToRgb,
);

export interface ShoreGlyph {
  readonly code: GlyphCode;
  readonly glow: ShoreGlowKind;
}

export interface BlossomTint {
  readonly stars: readonly GlyphCode[];
  readonly flecks: readonly GlyphCode[];
}

const STONE_LEVELS: readonly (readonly [string, string])[] = [
  ['#34403f', '.'],
  ['#465453', ':'],
  ['#5e6f70', 'o'],
  ['#7d9094', 'O'],
  ['#a2b4b8', '0'],
  ['#cfdde0', '@'],
];

const BLOSSOM_TINTS: readonly (readonly [string, string, string, string])[] = [
  ['#5e3446', '#93506c', '#d887a6', '#ffc6d8'],
  ['#643a40', '#9c5a66', '#e294a2', '#ffd2da'],
  ['#563452', '#8a5480', '#cc8cb8', '#f4c8e2'],
];

export const STONE_CODES = STONE_LEVELS.map(([color, char]) => glyphCode(color, char));
export const STONE_RIM_CODE = glyphCode('#2a3332', ':');
export const MOSS_CODES = ['#7fae6a', '#a3cc86'].flatMap((color) => glyphCodes(color, ',;"\'.'));
export const FALLEN_PETAL_CODES = ['#c98399', '#f0aec2'].map((color) => glyphCode(color, '*'));
export const CANOPY_SHADE_CODE = glyphCode('#1e1c18', ' ');
export const BRANCH_CODES = glyphCodes('#8a6448', '-\\|/');
export const GRASS_CODES = ['#4a6e3e', '#62894f', '#7aa262'].flatMap((color) =>
  glyphCodes(color, '"\'"\','),
);
export const BARE_GROUND_CODE = glyphCode('#4a6e3e', ' ');

export const BLOSSOM_TINT_CODES: readonly BlossomTint[] = BLOSSOM_TINTS.map((tint) => ({
  stars: tint.map((color) => glyphCode(color, '*')),
  flecks: [glyphCode(tint[0], '.'), glyphCode(tint[0], "'"), glyphCode(tint[1], '.')],
}));

export const pickCode = (codes: readonly GlyphCode[], unit: number): GlyphCode =>
  codes[Math.min(codes.length - 1, Math.floor(unit * codes.length))] ?? 0;
