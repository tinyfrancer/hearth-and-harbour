/*
 * The chart's panel on a phone (wave 18): what a player decides by comes
 * first and stays in view (the seal and name, the day, the level, Row out),
 * the rest in a box of its own that scrolls; the map is cropped round the
 * landing picked, never shrunk; and a phone on its side has the map beside it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startIdleRun } from '../../src/core/idleRun';
import { newGame, type GameState } from '../../src/core/state';
import { CONTENT } from '../../src/data';
import { chartPanel, chartShiftY, levelWords } from '../../src/scene/chartPanel';
import { combatLevel } from '../../src/core/bounty';

const me = (clears = 1): GameState => ({
  ...newGame('Cody', 0),
  dungeons: { tidepool_cave: { clears } },
});

beforeEach(() => {
  vi.stubGlobal('devicePixelRatio', 3);
});
afterEach(() => vi.unstubAllGlobals());

const open = (state: () => GameState) => {
  const panel = chartPanel({
    content: CONTENT,
    state,
    rowOut: () => {},
    close: () => {},
    today: (id) => (id === 'tidepool_cave' ? 'slack_tide' : null),
  });
  panel.pick('tidepool_cave');
  return panel;
};

describe('the chart’s panel on a phone', () => {
  it('puts the decision first and the rest in a scrolling box, the buttons last', () => {
    const panel = open(() => me());
    const detail = panel.el.querySelector('.chart-detail')!;
    const order = [...detail.children].map((c) => c.className);
    expect(order[0]).toBe('chart-name');
    expect(order.indexOf('chart-day')).toBeLessThan(order.indexOf('chart-goal-row'));
    expect(order.indexOf('chart-goal-row')).toBeLessThan(order.indexOf('chart-more-box'));
    expect(order.at(-1)).toBe('chart-go');
    // The line, the record and what to bring are in the box that scrolls, not above it.
    const more = detail.querySelector('.chart-more')!;
    expect(more.querySelector('.chart-bring')).not.toBeNull();
    expect(more.querySelector('.chart-record')).not.toBeNull();
    // The level, short; said in full to a screen reader.
    const level = detail.querySelector('.chart-goal-row .chart-level')!;
    expect(level.textContent).toBe(levelWords(1, combatLevel(me())));
    expect(level.getAttribute('aria-label')).toMatch(/^Meant for combat level 1\./);
    const go = detail.querySelector('.chart-go')!;
    expect([...go.querySelectorAll('button')].map((b) => b.textContent)).toContain('Row out');
  });

  it('counts the trips home, and turns the seal gold after fifty', () => {
    const record = (clears: number) =>
      open(() => me(clears)).el.querySelector('.chart-record')!.textContent;
    expect([record(0), record(1), record(49)]).toEqual([
      'No trips home yet',
      '1 trip home',
      '49 trips home',
    ]);
  });

  it('offers the way home in place of Row out while the hero is away there', () => {
    const sent = startIdleRun(me(), 'tidepool_cave', CONTENT, 0);
    if (!sent.ok) throw new Error(sent.reason);
    const calls: string[] = [];
    const panel = chartPanel({
      content: CONTENT,
      state: () => sent.state,
      rowOut: () => calls.push('out'),
      callHome: () => calls.push('home'),
      close: () => {},
    });
    const buttons = [...panel.el.querySelectorAll<HTMLButtonElement>('.chart-go button')];
    expect(buttons.map((b) => b.textContent)).toEqual(['Call the hero home']);
    buttons[0]!.click();
    expect(calls).toEqual(['home']);
  });

  it('fits a phone on its side: the map narrow enough to leave the landing room beside it', () => {
    const wide = (w: number, h: number): number => {
      vi.stubGlobal('innerWidth', w);
      vi.stubGlobal('innerHeight', h);
      return parseFloat(open(() => me()).el.querySelector<HTMLElement>('.chart-map')!.style.width);
    };
    // An iPhone Duo folded, on its side; the same upright has the map the width of the screen.
    expect(wide(594, 368)).toBeLessThanOrEqual(594 * 0.6);
    expect(wide(382, 580)).toBeGreaterThan(382 * 0.8);
  });

  it('crops the map round the landing picked, never past its edges', () => {
    expect(chartShiftY(300, 300, 120)).toBe(0);
    expect(chartShiftY(300, 400, 120)).toBe(0);
    // The landing in the middle of a shorter box.
    expect(chartShiftY(300, 200, 150)).toBe(50);
    // Near the top or the bottom, the map's edge holds.
    expect(chartShiftY(300, 200, 40)).toBe(0);
    expect(chartShiftY(300, 200, 290)).toBe(100);
    // Not laid out yet (jsdom): uncropped.
    expect(chartShiftY(300, 0, 150)).toBe(0);
  });

  it('runs a landing’s name inward near the map’s edge, never off it', () => {
    // Lane B's Burrow landing is near the map's left edge (B20): its name starts at it.
    const panel = open(() => me());
    const side = (id: string) =>
      panel.el.querySelector<HTMLElement>(`.chart-landing[data-id="${id}"]`)?.dataset.side;
    expect(side('thistlewood_burrow')).toBe('start');
    expect(side('tidepool_cave')).not.toBe('start');
  });

  it('keeps the ferryman’s word over the map, and says what opens a landing not open', () => {
    const panel = chartPanel({
      content: CONTENT,
      state: () => newGame('Cody', 0),
      say: { who: 'Pascoe', line: 'A line.' },
      rowOut: () => {},
      close: () => {},
    });
    expect(panel.el.querySelector('.chart-map .chart-say')!.textContent).toBe('Pascoe: A line.');
    panel.pick('thistlewood_burrow');
    expect(panel.el.querySelector('.chart-go')).toBeNull();
    expect(panel.el.querySelector('.chart-more .chart-unlock')).not.toBeNull();
  });
});
