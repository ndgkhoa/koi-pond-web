const HARMONICS = 24;
const SILENCE = 0.0001;
const SUSTAIN = 0.45;
const VIBRATO_HZ = 5.2;
const VIBRATO_CENTS = 9;
const VIBRATO_FROM_SECONDS = 0.3;

interface Envelope {
  readonly peak: number;
  readonly attack: number;
  readonly hold: number;
  readonly release: number;
  readonly echo?: number;
}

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
    this.#thinPulse = pulseWave(context, 0.25);
    this.#squarePulse = pulseWave(context, 0.5);
    this.#noise = noiseBuffer(context);
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.ratio.value = 4;
    this.output.connect(limiter).connect(context.destination);
  }

  lead(time: number, midi: number, seconds: number): void {
    const voice = { peak: 0.17, attack: 0.008, hold: seconds, release: 0.09, echo: 0.35 };
    const tone = this.#oscillator(
      time,
      midi,
      voice,
      this.#lowpass(2600, this.#envelope(time, voice)),
    );
    tone.setPeriodicWave(this.#thinPulse);
    if (seconds > VIBRATO_FROM_SECONDS) this.#vibrato(tone, time, seconds);
  }

  arpeggio(time: number, midi: number, seconds: number): void {
    const voice = { peak: 0.04, attack: 0.004, hold: seconds, release: 0.04, echo: 0.12 };
    const tone = this.#oscillator(
      time,
      midi,
      voice,
      this.#lowpass(1700, this.#envelope(time, voice)),
    );
    tone.setPeriodicWave(this.#squarePulse);
  }

  bass(time: number, midi: number, seconds: number): void {
    const voice = { peak: 0.26, attack: 0.008, hold: seconds, release: 0.06 };
    this.#oscillator(time, midi, voice, this.#envelope(time, voice)).type = 'triangle';
  }

  kick(time: number): void {
    const voice = { peak: 0.14, attack: 0.003, hold: 0.16, release: 0.08 };
    const tone = this.#oscillator(time, 36, voice, this.#envelope(time, voice));
    tone.frequency.setValueAtTime(120, time);
    tone.frequency.exponentialRampToValueAtTime(46, time + 0.11);
  }

  snare(time: number): void {
    this.#burst(time, 'bandpass', 1800, { peak: 0.035, attack: 0.002, hold: 0.07, release: 0.03 });
  }

  hat(time: number, accented: boolean): void {
    const peak = accented ? 0.02 : 0.01;
    this.#burst(time, 'highpass', 7000, { peak, attack: 0.002, hold: 0.02, release: 0.03 });
  }

  #createEcho(seconds: number): GainNode {
    const input = this.#context.createGain();
    const delay = this.#context.createDelay(1);
    const damping = this.#lowpass(1800, this.output);
    const feedback = this.#context.createGain();
    delay.delayTime.value = seconds;
    feedback.gain.value = 0.34;
    input.connect(delay).connect(damping);
    damping.connect(feedback).connect(delay);
    return input;
  }

  #lowpass(cutoff: number, destination: AudioNode): BiquadFilterNode {
    const filter = this.#context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    filter.connect(destination);
    return filter;
  }

  #envelope(time: number, { peak, attack, hold, release, echo }: Envelope): GainNode {
    const gain = this.#context.createGain();
    gain.gain.setValueAtTime(SILENCE, time);
    gain.gain.linearRampToValueAtTime(peak, time + attack);
    gain.gain.exponentialRampToValueAtTime(peak * SUSTAIN, time + Math.max(attack + 0.01, hold));
    gain.gain.exponentialRampToValueAtTime(SILENCE, time + hold + release);
    gain.connect(this.output);
    if (echo) {
      const send = this.#context.createGain();
      send.gain.value = echo;
      gain.connect(send).connect(this.#echo);
    }
    return gain;
  }

  #oscillator(time: number, midi: number, voice: Envelope, destination: AudioNode): OscillatorNode {
    const oscillator = this.#context.createOscillator();
    oscillator.frequency.value = frequency(midi);
    oscillator.connect(destination);
    oscillator.start(time);
    oscillator.stop(time + voice.hold + voice.release);
    return oscillator;
  }

  #vibrato(tone: OscillatorNode, time: number, seconds: number): void {
    const wobble = this.#context.createOscillator();
    const depth = this.#context.createGain();
    wobble.frequency.value = VIBRATO_HZ;
    depth.gain.setValueAtTime(0, time);
    depth.gain.linearRampToValueAtTime(VIBRATO_CENTS, time + seconds);
    wobble.connect(depth).connect(tone.detune);
    wobble.start(time);
    wobble.stop(time + seconds);
  }

  #burst(time: number, type: BiquadFilterType, cutoff: number, voice: Envelope): void {
    const source = this.#context.createBufferSource();
    const filter = this.#context.createBiquadFilter();
    source.buffer = this.#noise;
    filter.type = type;
    filter.frequency.value = cutoff;
    source.connect(filter).connect(this.#envelope(time, voice));
    source.start(time, Math.random() * 0.5);
    source.stop(time + voice.hold + voice.release);
  }
}
