export interface Voice {
  readonly peak: number;
  readonly attack: number;
  readonly release: number;
  readonly echo?: number;
}

interface TonalVoice extends Voice {
  readonly duty: number;
  readonly cutoff: number;
}

interface StruckVoice extends Voice {
  readonly seconds: number;
}

export interface NoiseVoice extends StruckVoice {
  readonly filter: BiquadFilterType;
  readonly cutoff: number;
}

export const LEAD: TonalVoice = {
  peak: 0.17,
  attack: 0.008,
  release: 0.09,
  echo: 0.35,
  duty: 0.25,
  cutoff: 2600,
};

export const ARPEGGIO: TonalVoice = {
  peak: 0.04,
  attack: 0.004,
  release: 0.04,
  echo: 0.12,
  duty: 0.5,
  cutoff: 1700,
};

export const BASS: Voice = { peak: 0.26, attack: 0.008, release: 0.06 };

export const KICK: StruckVoice & {
  readonly sweep: readonly [number, number];
  readonly drop: number;
} = { peak: 0.14, attack: 0.003, release: 0.08, seconds: 0.16, sweep: [120, 46], drop: 0.11 };

export const SNARE: NoiseVoice = {
  peak: 0.035,
  attack: 0.002,
  release: 0.03,
  seconds: 0.07,
  filter: 'bandpass',
  cutoff: 1800,
};

export const HAT: NoiseVoice = {
  peak: 0.01,
  attack: 0.002,
  release: 0.03,
  seconds: 0.02,
  filter: 'highpass',
  cutoff: 7000,
};

export const ACCENTED_HAT: NoiseVoice = { ...HAT, peak: 0.02 };

export const VIBRATO = { hertz: 5.2, cents: 9, fromSeconds: 0.3 } as const;
export const ECHO = { cutoff: 1800, feedback: 0.34 } as const;
export const LIMITER = { threshold: -14, ratio: 4 } as const;
