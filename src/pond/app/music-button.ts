import type { BasinRipples } from '~/pond/effects/basin-ripples';
import { MusicPlayer } from '~/pond/music/music-player';
import type { StoneBasin } from '~/pond/scenery/stone-basin';

export class MusicButton {
  readonly #button: HTMLButtonElement;
  readonly #player = new MusicPlayer();
  #highlighted = { pointed: false, focused: false };

  constructor(button: HTMLButtonElement, signal: AbortSignal) {
    this.#button = button;
    const options = { signal };
    button.addEventListener('click', () => this.#toggle(), options);
    button.addEventListener('pointerenter', () => this.#highlight({ pointed: true }), options);
    button.addEventListener('pointerleave', () => this.#highlight({ pointed: false }), options);
    button.addEventListener(
      'focus',
      () => this.#highlight({ focused: button.matches(':focus-visible') }),
      options,
    );
    button.addEventListener('blur', () => this.#highlight({ focused: false }), options);
    document.addEventListener('visibilitychange', () => this.#followVisibility(), options);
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
    const { pointed, focused } = this.#highlighted;
    ripples.setState({ playing: this.#player.playing, hovered: pointed || focused });
    if (this.#player.takePlayedNotes() > 0) ripples.ring();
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

  async #followVisibility(): Promise<void> {
    await this.#player.setAudible(!document.hidden);
    this.#reflectState();
  }

  #highlight(change: { pointed: boolean } | { focused: boolean }): void {
    this.#highlighted = { ...this.#highlighted, ...change };
  }

  #reflectState(): void {
    this.#button.setAttribute('aria-pressed', String(this.#player.playing));
  }
}
