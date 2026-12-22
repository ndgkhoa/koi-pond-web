import { describe, expect, it } from 'vitest';
import { createRandom } from '~/pond/core/random';

describe('createRandom', () => {
  it('repeats the same sequence for the same seed', () => {
    const a = createRandom(42);
    const b = createRandom(42);
    expect(Array.from({ length: 5 }, () => a.next())).toEqual(
      Array.from({ length: 5 }, () => b.next()),
    );
  });

  it('keeps range and int inside their bounds', () => {
    const random = createRandom(7);
    for (let k = 0; k < 1000; k++) {
      const value = random.range(-3, 5);
      expect(value).toBeGreaterThanOrEqual(-3);
      expect(value).toBeLessThan(5);
      expect(random.int(4)).toBeLessThan(4);
    }
  });

  it('treats chance(0) as never and chance(1) as always', () => {
    const random = createRandom(1);
    expect(random.chance(0)).toBe(false);
    expect(random.chance(1)).toBe(true);
  });
});
