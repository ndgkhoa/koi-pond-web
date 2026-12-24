export interface Chord {
  readonly root: number;
  readonly arpeggio: readonly [number, number, number, number];
}

export interface LeadNote {
  readonly midi: number;
  readonly eighths: number;
}

interface Phrase {
  readonly lead: readonly number[];
  readonly chords: readonly [Chord, Chord];
}

export const BEATS_PER_MINUTE = 88;
export const EIGHTH_SECONDS = 30 / BEATS_PER_MINUTE;
export const EIGHTHS_PER_BAR = 8;
export const EIGHTHS_PER_PHRASE = 16;

const HOLD = -1;
const REST = 0;
const OCTAVE = 12;

const G_MINOR: Chord = { root: 43, arpeggio: [55, 58, 62, 67] };
const E_FLAT: Chord = { root: 39, arpeggio: [55, 58, 63, 67] };
const D_SUSPENDED: Chord = { root: 38, arpeggio: [57, 62, 67, 69] };

const OPENING: Phrase = {
  lead: [74, HOLD, 70, 69, 67, HOLD, 69, 70, 69, HOLD, 67, 63, 62, HOLD, HOLD, REST],
  chords: [G_MINOR, D_SUSPENDED],
};
const ANSWER: Phrase = {
  lead: [67, HOLD, 69, 70, 74, HOLD, 75, 74, 70, HOLD, 69, 67, 69, HOLD, HOLD, REST],
  chords: [G_MINOR, D_SUSPENDED],
};
const RISE: Phrase = {
  lead: [75, HOLD, 74, 70, 69, HOLD, 70, 74, 79, HOLD, 75, 74, 70, HOLD, 69, REST],
  chords: [E_FLAT, G_MINOR],
};
const DESCENT: Phrase = {
  lead: [74, 70, 69, 67, 63, HOLD, 67, 69, 62, HOLD, HOLD, REST, 67, 69, 70, REST],
  chords: [E_FLAT, D_SUSPENDED],
};
const BREATH: Phrase = {
  lead: [70, HOLD, HOLD, REST, 69, HOLD, HOLD, REST, 67, HOLD, HOLD, HOLD, HOLD, REST, REST, REST],
  chords: [E_FLAT, G_MINOR],
};

const ARRANGEMENT = [OPENING, ANSWER, OPENING, RISE, DESCENT, ANSWER, RISE, BREATH] as const;
const HIGH_PHRASES: readonly number[] = [4, 5];

export const SONG_EIGHTHS = ARRANGEMENT.length * EIGHTHS_PER_PHRASE;

const phraseIndexAt = (step: number): number =>
  Math.floor(step / EIGHTHS_PER_PHRASE) % ARRANGEMENT.length;

const phraseAt = (step: number): Phrase => ARRANGEMENT[phraseIndexAt(step)] ?? OPENING;

export const chordAt = (step: number): Chord =>
  phraseAt(step).chords[step % EIGHTHS_PER_PHRASE < EIGHTHS_PER_BAR ? 0 : 1];

export const leadAt = (step: number): LeadNote | null => {
  const { lead } = phraseAt(step);
  const position = step % EIGHTHS_PER_PHRASE;
  const midi = lead[position] ?? REST;
  if (midi <= REST) return null;
  let eighths = 1;
  while (lead[position + eighths] === HOLD) eighths++;
  const everySecondTime = Math.floor(step / SONG_EIGHTHS) % 2 === 1;
  const raised = everySecondTime && HIGH_PHRASES.includes(phraseIndexAt(step));
  return { midi: raised ? midi + OCTAVE : midi, eighths };
};
