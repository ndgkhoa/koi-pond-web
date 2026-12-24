import { cellHash, clamp } from '~/pond/core/math';
import type { Stage } from '~/pond/core/stage';
import { GlowLayer } from '~/pond/render/glow-layer';
import { GlyphLayer } from '~/pond/render/glyph-layer';
import { EMPTY_GLYPH } from '~/pond/render/glyph-palette';
import { BLOSSOM_INK_INDEX, INK_STYLES, type InkStyle, NO_INK } from '~/pond/render/ink-styles';
import { type LightSpot, paintLightSpots } from '~/pond/render/light-spots';
import { SceneBuffer } from '~/pond/render/scene-buffer';
import { type BasinSurface, paintBasinSurface } from '~/pond/scenery/basin-surface';
import { waterCode, waterWave, writeWaterGlow } from '~/pond/scenery/moonlit-water';
import type { ShoreMap } from '~/pond/scenery/shore-map';
import { SHORE_GLOW_TONES } from '~/pond/scenery/shore-palette';

export interface RenderLayers {
  readonly glow: HTMLCanvasElement;
  readonly glyphs: HTMLCanvasElement;
}

const SHADOW_GLOW = 0.3;

const inkTone = (value: number): number => {
  if (value < 0.42) return 0;
  return value < 0.78 ? 1 : 2;
};

export class AsciiRenderer {
  readonly #buffer = new SceneBuffer();
  readonly #glow: GlowLayer;
  readonly #glyphs: GlyphLayer;
  #stage: Stage | null = null;
  #shore: ShoreMap | null = null;
  #cells = new Uint16Array(0);
  #hashes = new Float32Array(0);

  constructor(layers: RenderLayers) {
    this.#glow = new GlowLayer(layers.glow);
    this.#glyphs = new GlyphLayer(layers.glyphs);
  }

  resize(stage: Stage, dpr: number, shore: ShoreMap): void {
    this.#stage = stage;
    this.#shore = shore;
    this.#buffer.resize(stage);
    this.#glow.resize(stage, dpr);
    this.#glyphs.resize(stage, dpr);
    this.#cells = new Uint16Array(stage.cols * stage.rows);
    this.#hashes = Float32Array.from({ length: stage.cols * stage.rows }, (_, i) =>
      cellHash(i % stage.cols, Math.floor(i / stage.cols)),
    );
  }

  beginScene(): CanvasRenderingContext2D {
    return this.#buffer.begin();
  }

  present(waterTime: number, lights: readonly LightSpot[], basin: BasinSurface): number {
    const stage = this.#stage;
    const shore = this.#shore;
    if (!(stage && shore)) return 0;
    this.#buffer.classify();
    const out = this.#glow.pixels;
    for (let row = 0; row < stage.rows; row++) {
      for (let col = 0; col < stage.cols; col++) {
        const i = row * stage.cols + col;
        this.#cells[i] = this.#composeCell(shore, i, col, row, waterTime, out);
      }
    }
    paintBasinSurface(basin, stage, this.#cells, out);
    paintLightSpots(lights, stage, this.#cells, out);
    this.#glow.present();
    return this.#glyphs.draw(this.#cells);
  }

  #composeCell(
    shore: ShoreMap,
    i: number,
    col: number,
    row: number,
    waterTime: number,
    out: Uint8ClampedArray,
  ): number {
    const inkIndex = this.#buffer.inks[i] ?? NO_INK;
    const ink = inkIndex === NO_INK ? undefined : INK_STYLES[inkIndex];
    const value = this.#buffer.values[i] ?? 0;
    const shoreCode = shore.codes[i] ?? EMPTY_GLYPH;
    const visibleOnShore = shoreCode === EMPTY_GLYPH || inkIndex === BLOSSOM_INK_INDEX;
    if (ink && visibleOnShore && value >= ink.shadowBelow) return this.#inkCell(ink, i, value, out);
    if (shoreCode !== EMPTY_GLYPH) {
      this.#shoreGlow(shore, i, out);
      return shoreCode;
    }
    return this.#waterCell(shore, i, col, row, waterTime, ink !== undefined, out);
  }

  #inkCell(ink: InkStyle, i: number, value: number, out: Uint8ClampedArray): number {
    const jitter = value + ((this.#hashes[i] ?? 0) - 0.5) * 0.3;
    const step = clamp(Math.floor(jitter * ink.ramp.length), 0, ink.ramp.length - 1);
    const k = 0.45 + value * 0.75;
    for (let c = 0; c < 3; c++) out[i * 4 + c] = (ink.glow[c] ?? 0) * k;
    return ink.codes[inkTone(value)]?.[step] ?? EMPTY_GLYPH;
  }

  #shoreGlow(shore: ShoreMap, i: number, out: Uint8ClampedArray): void {
    const tone = SHORE_GLOW_TONES[shore.glow[i] ?? 0];
    const k = 0.8 + (this.#hashes[i] ?? 0) * 0.4;
    for (let c = 0; c < 3; c++) out[i * 4 + c] = (tone?.[c] ?? 0) * k;
  }

  #waterCell(
    shore: ShoreMap,
    i: number,
    col: number,
    row: number,
    t: number,
    shadowed: boolean,
    out: Uint8ClampedArray,
  ): number {
    const shade = shore.waterShade[i] ?? 1;
    const light = (shore.moonLight[i] ?? 0) * Math.min(1, shade);
    const wave = waterWave(col, row, t);
    const dim = shadowed || shade < 0.5;
    writeWaterGlow(out, i * 4, light, wave, (shadowed ? SHADOW_GLOW : 1) * shade);
    const level = shore.waterLevel[i] ?? 0;
    return waterCode(col, row, t, wave, light, dim, level, shore.waterCalm[i] ?? 0);
  }
}
