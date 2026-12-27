import { describe, expect, it } from 'vitest';
import { CUES } from '../../src/audio/cues';
import { PLACES } from '../../src/audio/places';

const cues = Object.entries(CUES);
const lasts = (voices: readonly { ms: number; delayMs?: number }[]): number =>
  Math.max(...voices.map(({ ms, delayMs = 0 }) => ms + delayMs));

describe('the cues', () => {
  it('are short, and the ones heard for hours shortest of all', () => {
    for (const [id, { voices }] of cues) expect(lasts(voices), id).toBeLessThanOrEqual(2000);
    for (const id of ['tap', 'chop', 'pick', 'strike', 'miss'] as const)
      expect(lasts(CUES[id].voices), id).toBeLessThanOrEqual(200);
  });

  it('never go below nothing or off the end of hearing, however they stray', () => {
    const all = [
      ...cues,
      ...Object.entries(PLACES).flatMap(([id, { over }]) => over.map((now) => [id, now] as const)),
    ];
    for (const [id, { voices, stray = 0 }] of all)
      for (const { from, to = from, gain } of voices) {
        expect(Math.min(from, to) * (1 - stray), id).toBeGreaterThan(60);
        expect(Math.max(from, to) * (1 + stray), id).toBeLessThan(8000);
        expect(gain, id).toBeGreaterThan(0);
      }
  });

  it('each say something a phone’s speaker can', () => {
    for (const [id, { voices }] of cues)
      expect(
        voices.some(({ from }) => from >= 300),
        id,
      ).toBe(true);
  });

  it('are louder than the place they are heard in', () => {
    const loudest = Math.max(
      ...Object.values(PLACES).flatMap(({ layers }) => layers.map(({ gain }) => gain)),
    );
    for (const id of ['chop', 'strike', 'level', 'home'] as const)
      expect(Math.max(...CUES[id].voices.map(({ gain }) => gain)), id).toBeGreaterThan(loudest);
  });
});
