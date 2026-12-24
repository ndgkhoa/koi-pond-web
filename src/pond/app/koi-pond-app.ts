import { MusicButton } from '~/pond/app/music-button';
import { PondWorld } from '~/pond/app/pond-world';
import { createMotionPreference, type MotionPreference } from '~/pond/core/motion';
import { createRandom } from '~/pond/core/random';
import { createStage } from '~/pond/core/stage';
import { AsciiRenderer, type RenderLayers } from '~/pond/render/ascii-renderer';

const MAX_FRAME_SECONDS = 0.05;
const WATER_TICKS_PER_SECOND = 20;
const STARTLE_SPEED = 1100;

export interface KoiPondElements extends RenderLayers {
  readonly surface: HTMLElement;
  readonly music: HTMLButtonElement;
}

interface SceneSize {
  readonly width: number;
  readonly height: number;
  readonly dpr: number;
}

export class KoiPondApp {
  readonly #elements: KoiPondElements;
  readonly #renderer: AsciiRenderer;
  readonly #motion: MotionPreference;
  readonly #random = createRandom();
  readonly #observer: ResizeObserver;
  readonly #pointer = { x: 0, y: 0, t: 0 };
  readonly #abort = new AbortController();
  readonly #music: MusicButton;
  #world: PondWorld | null = null;
  #built: SceneSize | null = null;
  #observed: { width: number; height: number } = { width: 0, height: 0 };
  #frame = 0;
  #last = 0;

  constructor(elements: KoiPondElements, reducedMotion: boolean) {
    this.#elements = elements;
    this.#renderer = new AsciiRenderer(elements);
    this.#motion = createMotionPreference(reducedMotion);
    this.#music = new MusicButton(elements.music, this.#abort.signal);
    this.#observer = new ResizeObserver((entries) => {
      const rect = entries.at(-1)?.contentRect;
      if (rect) this.#observed = { width: Math.round(rect.width), height: Math.round(rect.height) };
    });
  }

  start(): void {
    const rect = this.#elements.surface.getBoundingClientRect();
    this.#observed = { width: Math.round(rect.width), height: Math.round(rect.height) };
    this.#observer.observe(this.#elements.surface);
    this.#listen();
    this.#last = performance.now();
    this.#frame = requestAnimationFrame(this.#tick);
  }

  stop(): void {
    cancelAnimationFrame(this.#frame);
    this.#observer.disconnect();
    this.#abort.abort();
  }

  #currentSize(): SceneSize {
    return { ...this.#observed, dpr: window.devicePixelRatio || 1 };
  }

  #isStale(size: SceneSize): boolean {
    const built = this.#built;
    if (!built) return true;
    return built.width !== size.width || built.height !== size.height || built.dpr !== size.dpr;
  }

  #rebuild(size: SceneSize, time: number): PondWorld {
    const stage = createStage(size.width, size.height);
    const world = new PondWorld(stage, this.#random, this.#motion, time);
    this.#renderer.resize(stage, size.dpr, world.shore);
    this.#music.placeOver(world.layout.basin);
    this.#world = world;
    this.#built = size;
    this.#elements.surface.setAttribute('data-state', 'running');
    return world;
  }

  readonly #tick = (now: number): void => {
    const time = now / 1000;
    const dt = Math.min(MAX_FRAME_SECONDS, (now - this.#last) / 1000);
    this.#last = now;
    const size = this.#currentSize();
    const world = this.#world && !this.#isStale(size) ? this.#world : this.#rebuild(size, time);
    this.#music.animate(world.basinRipples);
    world.update(dt, time);
    world.draw(this.#renderer.beginScene(), time);
    const waterTime =
      (Math.floor(time * WATER_TICKS_PER_SECOND) / WATER_TICKS_PER_SECOND) * this.#motion.scale;
    this.#renderer.present(waterTime, world.fireflies.lights, world.basinRipples);
    this.#frame = requestAnimationFrame(this.#tick);
  };

  #listen(): void {
    const { surface } = this.#elements;
    const options = { signal: this.#abort.signal };
    surface.addEventListener('pointermove', (event) => this.#onPointerMove(event), options);
    surface.addEventListener('pointerleave', () => this.#resetPointer(), options);
    surface.addEventListener('pointerdown', (event) => this.#onPointerDown(event), options);
    for (const canvas of [this.#elements.glow, this.#elements.glyphs]) {
      canvas.addEventListener('contextrestored', () => this.#invalidate(), options);
    }
  }

  #localPoint(event: PointerEvent): { x: number; y: number } {
    const rect = this.#elements.surface.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  #onPointerMove(event: PointerEvent): void {
    const now = performance.now();
    const { x, y } = this.#localPoint(event);
    const elapsed = Math.max(1, now - this.#pointer.t);
    const speed = (Math.hypot(x - this.#pointer.x, y - this.#pointer.y) / elapsed) * 1000;
    if (this.#pointer.t && speed > STARTLE_SPEED) this.#world?.startle(x, y, now / 1000);
    Object.assign(this.#pointer, { x, y, t: now });
  }

  #invalidate(): void {
    this.#built = null;
  }

  #resetPointer(): void {
    this.#pointer.t = 0;
  }

  #onPointerDown(event: PointerEvent): void {
    const { x, y } = this.#localPoint(event);
    this.#world?.dropFood(x, y);
  }
}
