import type { ChipSynth } from '~/pond/music/chip-synth';
import { chordAt, EIGHTH_SECONDS, EIGHTHS_PER_BAR, leadAt } from '~/pond/music/retro-song';

const OCTAVE = 12;
const LEAD_LENGTH = 0.88;
const ARPEGGIO_LENGTH = 0.4;
const BASS_LENGTH = 1.2;

export type Band = Pick<ChipSynth, 'lead' | 'arpeggio' | 'bass' | 'kick' | 'snare' | 'hat'>;

export const performStep = (band: Band, step: number, time: number): boolean => {
  const beat = step % EIGHTHS_PER_BAR;
  const chord = chordAt(step);
  const note = leadAt(step);
  if (note) band.lead(time, note.midi, note.eighths * EIGHTH_SECONDS * LEAD_LENGTH);
  for (let half = 0; half < 2; half++) {
    const midi = chord.arpeggio[(step * 2 + half) % chord.arpeggio.length] ?? chord.root;
    band.arpeggio(time + (half * EIGHTH_SECONDS) / 2, midi, EIGHTH_SECONDS * ARPEGGIO_LENGTH);
  }
  if (beat % 2 === 0) {
    band.bass(time, chord.root + (beat === 6 ? OCTAVE : 0), EIGHTH_SECONDS * BASS_LENGTH);
  }
  if (beat % 4 === 0) band.kick(time);
  if (beat === 4) band.snare(time);
  band.hat(time, beat % 2 === 1);
  return note !== null;
};
