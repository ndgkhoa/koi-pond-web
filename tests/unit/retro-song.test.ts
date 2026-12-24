import { describe, expect, it } from 'vitest';
import { type Band, performStep } from '~/pond/music/perform-step';
import {
  BEATS_PER_MINUTE,
  chordAt,
  EIGHTH_SECONDS,
  EIGHTHS_PER_PHRASE,
  leadAt,
  SONG_EIGHTHS,
} from '~/pond/music/retro-song';

const steps = Array.from({ length: SONG_EIGHTHS * 2 }, (_, step) => step);
const JAPANESE_SCALE = [2, 3, 7, 9, 10];

describe('retro song', () => {
  it('plays two eighths per beat', () => {
    expect(EIGHTH_SECONDS * 2 * BEATS_PER_MINUTE).toBeCloseTo(60);
  });

  it('keeps the melody inside its five-note scale', () => {
    const notes = steps.flatMap((step) => leadAt(step)?.midi ?? []);
    expect(notes.length).toBeGreaterThan(100);
    for (const midi of notes) expect(JAPANESE_SCALE).toContain(midi % 12);
  });

  it('never holds a note past its phrase or into the next note', () => {
    for (const step of steps) {
      const note = leadAt(step);
      if (!note) continue;
      expect((step % EIGHTHS_PER_PHRASE) + note.eighths).toBeLessThanOrEqual(EIGHTHS_PER_PHRASE);
      for (let i = 1; i < note.eighths; i++) expect(leadAt(step + i)).toBeNull();
    }
  });

  it('varies the second pass and then repeats', () => {
    const melody = (from: number) =>
      steps.slice(0, SONG_EIGHTHS).map((step) => leadAt(from + step)?.midi ?? 0);
    expect(melody(SONG_EIGHTHS)).not.toEqual(melody(0));
    expect(melody(SONG_EIGHTHS * 2)).toEqual(melody(0));
  });

  it('reports a note exactly when the lead plays one', () => {
    const played: number[] = [];
    const roots: number[] = [];
    const silent = () => undefined;
    const band: Band = {
      lead: (time) => played.push(time),
      bass: (_time, midi) => roots.push(midi),
      arpeggio: silent,
      kick: silent,
      snare: silent,
      hat: silent,
    };
    const reported = steps.filter((step) => performStep(band, step, step));
    expect(reported).toEqual(played);
    expect(roots[0]).toBe(chordAt(0).root);
  });
});
