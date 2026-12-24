import {
  ACCENTED_HAT,
  ARPEGGIO,
  BASS,
  ECHO,
  HAT,
  KICK,
  LEAD,
  LIMITER,
  type NoiseVoice,
  SNARE,
  VIBRATO,
  type Voice,
} from '~/pond/music/chip-voices';

const HARMONICS = 24;
const SILENCE = 0.0001;
const SUSTAIN = 0.45;
const MIN_DECAY_SECONDS = 0.01;
const NOISE_START_RANGE = 0.5;

const frequency = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

const pulseWave = (context: BaseAudioContext, duty: number): PeriodicWave => {
  const real = Float32Array.from({ length: HARMONICS }, (_, k) =>
    k === 0 ? 0 : (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty),
  );
  return context.createPeriodicWave(real, new Float32Array(HARMONICS));
};

const noiseBuffer = (context: BaseAudioContext): AudioBuffer => {
  const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return buffer;
};

export class ChipSynth {
  readonly output: GainNode;
  readonly #context: BaseAudioContext;
  readonly #echo: GainNode;
  readonly #thinPulse: PeriodicWave;
  readonly #squarePulse: PeriodicWave;
  readonly #noise: AudioBuffer;

  constructor(context: BaseAudioContext, echoSeconds: number) {
    this.#context = context;
    this.output = context.createGain();
    this.#echo = this.#createEcho(echoSeconds);
    this.#thinPulse = pulseWave(context, LEAD.duty);
    this.#squarePulse = pulseWave(context, ARPEGGIO.duty);
    this.#noise = noiseBuffer(context);
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = LIMITER.threshold;
    limiter.ratio.value = LIMITER.ratio;
    this.output.connect(limiter).connect(context.destination);
  }

  lead(time: number, midi: number, seconds: number): void {
    const filter = this.#filter('lowpass', LEAD.cutoff, this.#envelope(time, LEAD, seconds));
    const tone = this.#tone(time, frequency(midi), LEAD, seconds, filter);
    tone.setPeriodicWave(this.#thinPulse);
    if (seconds > VIBRATO.fromSeconds) this.#vibrato(tone, time, seconds);
  }

  arpeggio(time: number, midi: number, seconds: number): void {
    const envelope = this.#envelope(time, ARPEGGIO, seconds);
    const filter = this.#filter('lowpass', ARPEGGIO.cutoff, envelope);
    const tone = this.#tone(time, frequency(midi), ARPEGGIO, seconds, filter);
    tone.setPeriodicWave(this.#squarePulse);
  }

  bass(time: number, midi: number, seconds: number): void {
    const envelope = this.#envelope(time, BASS, seconds);
    this.#tone(time, frequency(midi), BASS, seconds, envelope).type = 'triangle';
  }

  kick(time: number): void {
    const [from, to] = KICK.sweep;
    const envelope = this.#envelope(time, KICK, KICK.seconds);
    const tone = this.#tone(time, from, KICK, KICK.seconds, envelope);
    tone.frequency.setValueAtTime(from, time);
    tone.frequency.exponentialRampToValueAtTime(to, time + KICK.drop);
  }

  snare(time: number): void {
    this.#burst(time, SNARE);
  }

  hat(time: number, accented: boolean): void {
    this.#burst(time, accented ? ACCENTED_HAT : HAT);
  }

  #createEcho(seconds: number): GainNode {
    const input = this.#context.createGain();
    const delay = this.#context.createDelay(1);
    const damping = this.#filter('lowpass', ECHO.cutoff, this.output);
    const feedback = this.#context.createGain();
    delay.delayTime.value = seconds;
    feedback.gain.value = ECHO.feedback;
    input.connect(delay).connect(damping);
    damping.connect(feedback).connect(delay);
    return input;
  }

  #filter(type: BiquadFilterType, cutoff: number, destination: AudioNode): BiquadFilterNode {
    const filter = this.#context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = cutoff;
    filter.connect(destination);
    return filter;
  }

  #envelope(time: number, { peak, attack, release, echo }: Voice, seconds: number): GainNode {
    const node = this.#context.createGain();
    const decayed = time + Math.max(attack + MIN_DECAY_SECONDS, seconds);
    node.gain.setValueAtTime(SILENCE, time);
    node.gain.linearRampToValueAtTime(peak, time + attack);
    node.gain.exponentialRampToValueAtTime(peak * SUSTAIN, decayed);
    node.gain.exponentialRampToValueAtTime(SILENCE, time + seconds + release);
    node.connect(this.output);
    if (echo) {
      const send = this.#context.createGain();
      send.gain.value = echo;
      node.connect(send).connect(this.#echo);
    }
    return node;
  }

  #tone(
    time: number,
    hertz: number,
    voice: Voice,
    seconds: number,
    destination: AudioNode,
  ): OscillatorNode {
    const oscillator = this.#context.createOscillator();
    oscillator.frequency.value = hertz;
    oscillator.connect(destination);
    oscillator.start(time);
    oscillator.stop(time + seconds + voice.release);
    return oscillator;
  }

  #vibrato(tone: OscillatorNode, time: number, seconds: number): void {
    const wobble = this.#context.createOscillator();
    const depth = this.#context.createGain();
    wobble.frequency.value = VIBRATO.hertz;
    depth.gain.setValueAtTime(0, time);
    depth.gain.linearRampToValueAtTime(VIBRATO.cents, time + seconds);
    wobble.connect(depth).connect(tone.detune);
    wobble.start(time);
    wobble.stop(time + seconds);
  }

  #burst(time: number, voice: NoiseVoice): void {
    const source = this.#context.createBufferSource();
    const envelope = this.#envelope(time, voice, voice.seconds);
    source.buffer = this.#noise;
    source.connect(this.#filter(voice.filter, voice.cutoff, envelope));
    source.start(time, Math.random() * NOISE_START_RANGE);
    source.stop(time + voice.seconds + voice.release);
  }
}
