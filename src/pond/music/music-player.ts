import { ChipSynth } from '~/pond/music/chip-synth';
import { performStep } from '~/pond/music/perform-step';
import { EIGHTH_SECONDS, EIGHTHS_PER_PHRASE } from '~/pond/music/retro-song';

const VOLUME = 0.5;
const LOOKAHEAD_SECONDS = 0.15;
const PUMP_MILLISECONDS = 30;
const START_DELAY_SECONDS = 0.1;
const FADE_SECONDS = 0.12;
const SUSPEND_AFTER_MILLISECONDS = 2500;
const ECHO_SECONDS = EIGHTH_SECONDS * 1.5;

interface Stereo {
  readonly context: AudioContext;
  readonly synth: ChipSynth;
}

export class MusicPlayer {
  readonly #upcoming: number[] = [];
  #stereo: Stereo | null = null;
  #playing = false;
  #step = 0;
  #nextTime = 0;
  #pump = 0;
  #sleep = 0;

  get playing(): boolean {
    return this.#playing;
  }

  async play(): Promise<void> {
    if (this.#playing) return;
    this.#playing = true;
    window.clearTimeout(this.#sleep);
    try {
      this.#stereo ??= this.#createStereo();
      await this.#stereo.context.resume();
    } catch {
      this.#playing = false;
    }
    if (this.#playing) this.#start(this.#stereo);
  }

  pause(): void {
    if (!this.#playing) return;
    this.#playing = false;
    this.#upcoming.length = 0;
    window.clearInterval(this.#pump);
    this.#fadeTo(0);
    this.#sleep = window.setTimeout(() => this.#suspend(), SUSPEND_AFTER_MILLISECONDS);
  }

  async setAudible(audible: boolean): Promise<void> {
    if (!this.#playing) return;
    if (!audible) {
      this.#suspend();
      return;
    }
    try {
      await this.#stereo?.context.resume();
    } catch {
      this.pause();
    }
  }

  takePlayedNotes(): number {
    const now = this.#stereo?.context.currentTime ?? 0;
    let played = 0;
    while ((this.#upcoming[0] ?? Number.POSITIVE_INFINITY) <= now) {
      this.#upcoming.shift();
      played++;
    }
    return played;
  }

  dispose(): void {
    this.#playing = false;
    window.clearInterval(this.#pump);
    window.clearTimeout(this.#sleep);
    this.#stereo?.context.close().catch(() => undefined);
    this.#stereo = null;
  }

  #createStereo(): Stereo {
    const context = new AudioContext();
    const synth = new ChipSynth(context, ECHO_SECONDS);
    synth.output.gain.value = 0;
    return { context, synth };
  }

  #start(stereo: Stereo | null): void {
    if (!stereo) return;
    window.clearInterval(this.#pump);
    this.#step -= this.#step % EIGHTHS_PER_PHRASE;
    this.#nextTime = stereo.context.currentTime + START_DELAY_SECONDS;
    this.#fadeTo(VOLUME);
    this.#pump = window.setInterval(() => this.#schedule(stereo), PUMP_MILLISECONDS);
  }

  #schedule({ context, synth }: Stereo): void {
    if (this.#nextTime < context.currentTime) {
      this.#nextTime = context.currentTime + START_DELAY_SECONDS;
    }
    while (this.#nextTime < context.currentTime + LOOKAHEAD_SECONDS) {
      if (performStep(synth, this.#step, this.#nextTime)) this.#upcoming.push(this.#nextTime);
      this.#nextTime += EIGHTH_SECONDS;
      this.#step++;
    }
  }

  #fadeTo(volume: number): void {
    if (!this.#stereo) return;
    const { context, synth } = this.#stereo;
    synth.output.gain.cancelScheduledValues(context.currentTime);
    synth.output.gain.setTargetAtTime(volume, context.currentTime, FADE_SECONDS);
  }

  #suspend(): void {
    this.#stereo?.context.suspend().catch(() => undefined);
  }
}
