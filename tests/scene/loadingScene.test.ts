import { describe, expect, it } from 'vitest';
import {
  CARD_MOST,
  CARD_WIDE,
  QUAY_W,
  boatX,
  cardWidth,
  loadingScene,
} from '../../src/scene/loadingScene';

// The loading card as a little harbour scene: honest about progress.

describe('the loading scene', () => {
  it('brings the boat in from the left to the quay, a step of the work at a time', () => {
    const xs = [0, 0.25, 0.5, 0.75, 1].map((p) => boatX(p, CARD_MOST));
    for (let i = 1; i < xs.length; i++) expect(xs[i]!).toBeGreaterThan(xs[i - 1]!);
    // Alongside the quay when the work is done, never into it, and never past it.
    expect(xs[4]!).toBeLessThan(CARD_MOST - QUAY_W);
    expect(boatX(2, CARD_MOST)).toBe(xs[4]);
    expect(boatX(-1, CARD_MOST)).toBe(xs[0]);
  });

  it('is no wider than the phone, and wider on a wide screen', () => {
    expect(cardWidth()).toBe(CARD_MOST);
    for (const width of [320, 382, 390, 594, 669, 951, 1440]) {
      const card = cardWidth({ width, height: 700 });
      expect(card, String(width)).toBeLessThanOrEqual(width - 60);
      expect(card, String(width)).toBeLessThanOrEqual(CARD_WIDE);
    }
  });

  it('says what it is and moves its bar a whole quarter at a time', () => {
    const card = loadingScene('day');
    expect(card.el.getAttribute('role')).toBe('status');
    expect(card.el.textContent).toMatch(/Gullwick/);
    const fill = card.el.querySelector<HTMLElement>('.scene-loading-fill')!;
    card.update(0.3, 1000);
    expect(fill.style.transform).toBe('scaleX(0.25)');
    card.update(1, 2000);
    expect(fill.style.transform).toBe('scaleX(1)');
  });
});
