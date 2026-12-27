import { describe, expect, it } from 'vitest';
import { advance } from '../../src/core/actions';
import { takeStock } from '../../src/core/achievements';
import { boatNews, leftInBoat } from '../../src/core/boat';
import { findIds } from '../../src/core/house';
import { startIdleRun } from '../../src/core/idleRun';
import { newGame, type GameState } from '../../src/core/state';
import { CONTENT } from '../../src/data';
import { characterAt } from '../data/fighting';

const CAVE = 'tidepool_cave';
const [first, second] = CONTENT.boat!;
const MINUTE = 60_000;
const home = (clears: number, more: Partial<GameState> = {}): GameState => ({
  ...newGame('Cody', 5),
  dungeons: { [CAVE]: { clears } },
  ...more,
});
const out = (clears: number): GameState => {
  const sent = startIdleRun(
    { ...characterAt(20), dungeons: { [CAVE]: { clears } } },
    CAVE,
    CONTENT,
    0,
    0,
  );
  if (!sent.ok) throw new Error(sent.reason);
  return sent.state;
};
const found = (state: GameState): string[] =>
  CONTENT.boat!.map(({ item }) => item).filter((id) => state.bank[id]);

describe('the bottom of the boat', () => {
  it('has nothing in it until enough trips have come home, then one thing a homecoming', () => {
    expect(leftInBoat(home(first!.trips - 1), 1, CONTENT)).toEqual([]);
    expect(leftInBoat(home(first!.trips), 1, CONTENT)).toEqual([first!.item]);
    expect(leftInBoat(home(second!.trips), second!.trips, CONTENT)).toEqual([
      first!.item,
      second!.item,
    ]);
  });

  it('gives an old save, long past both, one on each of its next two trips', () => {
    expect(leftInBoat(home(40), 1, CONTENT)).toEqual([first!.item]);
    expect(leftInBoat(home(41, { collection: [first!.item] }), 1, CONTENT)).toEqual([second!.item]);
    expect(leftInBoat(home(42), 2, CONTENT)).toEqual([first!.item, second!.item]);
  });

  it('gives each once ever, even to someone who sold it', () => {
    const both = CONTENT.boat!.map(({ item }) => item);
    expect(leftInBoat(home(90, { collection: both }), 5, CONTENT)).toEqual([]);
  });

  it('is the same however the time is cut, and said once', () => {
    const start = out(first!.trips - 1);
    const whole = advance(start, 30 * MINUTE, CONTENT);
    let cut = start;
    const said: string[] = [];
    for (let at = 0; at < 30 * MINUTE; at += 1000) {
      const next = takeStock(advance(cut, 1000, CONTENT), CONTENT).state;
      said.push(...boatNews(cut, next, CONTENT));
      cut = next;
    }
    expect(found(whole)).toEqual([first!.item, second!.item]);
    expect(found(cut)).toEqual(found(whole));
    expect(said).toEqual(found(whole));
  });

  it('is full of finds, worth showing', () => {
    for (const { item } of CONTENT.boat!) expect(findIds(CONTENT).has(item), item).toBe(true);
  });
});
