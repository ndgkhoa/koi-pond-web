import type { BasinRipples } from '~/pond/effects/basin-ripples';
import { MusicPlayer } from '~/pond/music/music-player';
import type { StoneBasin } from '~/pond/scenery/stone-basin';

const NOTE_RIPPLE = 0.85;

export class MusicButton {
  readonly #button: HTMLButtonElement;
  readonly #player = new MusicPlayer();
  #hovered = false;

  constructor(button: HTMLButtonElement, signal: AbortSignal) {
    this.#button = button;
    const options = { signal };
    button.addEventListener('click', () => this.#toggle(), options);
    for (const type of ['pointerenter', 'focus'] as const) {
      button.addEventListener(type, () => this.#hover(true), options);
    }
    for (const type of ['pointerleave', 'blur'] as const) {
      button.addEventListener(type, () => this.#hover(false), options);
    }
    document.addEventListener(
      'visibilitychange',
      () => this.#player.setAudible(!document.hidden),
      options,
    );
    signal.addEventListener('abort', () => this.#player.dispose(), { once: true });
  }

  placeOver(basin: StoneBasin): void {
    const { style } = this.#button;
    style.left = `${basin.x - basin.r}px`;
    style.top = `${basin.y - basin.r}px`;
    style.width = `${basin.r * 2}px`;
    style.height = `${basin.r * 2}px`;
    this.#button.hidden = false;
  }

  animate(ripples: BasinRipples): void {
    ripples.setState(this.#player.playing, this.#hovered);
    if (this.#player.takePlayedNotes() > 0) ripples.ring(NOTE_RIPPLE);
  }

  async #toggle(): Promise<void> {
    if (this.#player.playing) this.#player.pause();
    else {
      const started = this.#player.play();
      this.#reflectState();
      await started;
    }
    this.#reflectState();
  }

  #reflectState(): void {
    this.#button.setAttribute('aria-pressed', String(this.#player.playing));
  }

  #hover(hovered: boolean): void {
    this.#hovered = hovered;
  }
}
