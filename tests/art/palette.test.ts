import { describe, expect, it } from 'vitest';
import { DAY, DUSK, RAMPS, SHADES, baseColour, isShade } from '../../src/art/palette';
import { EMBER, KEY, NIGHT_KEY, PAPER, overprint } from '../../src/art/print/inks';

const light = (hex: string): number =>
  [1, 3, 5].reduce((sum, i) => sum + parseInt(hex.slice(i, i + 2), 16), 0);
const warmth = (hex: string): number => parseInt(hex.slice(1, 3), 16) - parseInt(hex.slice(5), 16);

describe('palette', () => {
  it('names every step of every ramp, lightest first', () => {
    expect(SHADES).toContain('wood4');
    expect(SHADES).not.toContain('wood5');
    expect(baseColour('wood1')).toBe(RAMPS.wood[0]);
    expect(baseColour('wood4')).toBe(RAMPS.wood[3]);
    expect(SHADES.length).toBe(Object.values(RAMPS).reduce((n, ramp) => n + ramp.length, 0));
    expect(isShade('grass2')).toBe(true);
    expect(isShade('grass9')).toBe(false);
  });

  it('prints the day in the inks as they are, never whiter than the paper by much', () => {
    for (const step of ['grass2', 'wood1', 'skin1', 'stone2', 'glass2'] as const)
      expect(DAY.colours[step]).toBe(baseColour(step));
    for (const step of SHADES)
      expect(light(DAY.colours[step]), step).toBeLessThanOrEqual(light(PAPER) + 30);
  });

  it('prints the evening as the day’s sheet with the blue block over it', () => {
    for (const step of ['grass2', 'wood1', 'skin1', 'stone2', 'sea2'] as const)
      expect(DUSK.colours[step]).toBe(overprint(baseColour(step)));
  });

  it('keeps more of their own colour on the living than on the land', () => {
    for (const ink of ['#f3bd8e', '#d64f38', '#a9d0c6', '#95cc4a']) {
      expect(light(overprint(ink, true))).toBeGreaterThan(light(overprint(ink)) + 60);
      expect(warmth(overprint(ink, true))).toBeGreaterThan(warmth(overprint(ink)));
      expect(light(overprint(ink, true))).toBeLessThan(light(ink));
    }
  });

  it('keeps fire as it is at any hour', () => {
    for (const step of ['fire1', 'fire2', 'fire3'] as const) {
      expect(DAY.colours[step]).toBe(baseColour(step));
      expect(DUSK.colours[step]).toBe(baseColour(step));
    }
  });

  it('lights windows and lamps at dusk instead of darkening them', () => {
    for (const pane of ['glass1', 'glass2', 'lamp1'] as const) {
      expect(warmth(DUSK.colours[pane])).toBeGreaterThan(90);
      expect(light(DUSK.colours[pane])).toBeGreaterThan(light(overprint(baseColour(pane))));
    }
    expect(DUSK.lightsOn).toBe(true);
    expect(DAY.lightsOn).toBe(false);
  });

  it('cuts every line in the one key ink, and has one hot ink', () => {
    expect(DAY.colours.ink1).toBe(KEY);
    expect(DUSK.colours.ink1).toBe(NIGHT_KEY);
    expect(warmth(EMBER)).toBeGreaterThan(150);
  });

  it('gives every step a colour in both palettes', () => {
    for (const palette of [DAY, DUSK])
      for (const step of SHADES) expect(palette.colours[step]).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('makes dusk darker than day', () => {
    for (const step of ['grass2', 'wood2', 'stone1', 'red2', 'skin1'] as const)
      expect(light(DUSK.colours[step])).toBeLessThan(light(DAY.colours[step]));
  });
});
