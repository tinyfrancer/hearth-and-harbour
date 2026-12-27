/**
 * The two lights the town is seen in, and the few colours a scene still lays
 * by hand (a marker, a pointer, what lies past the map's edge). Everything
 * else is printed in its own ink, by day and by dusk.
 */
export interface Palette {
  readonly name: 'day' | 'dusk';
  /** Whether lamps, windows and fires are lit. */
  readonly lightsOn: boolean;
  readonly colours: { readonly navy2: string; readonly gold1: string; readonly ink1: string };
}

export const DAY: Palette = {
  name: 'day',
  lightsOn: false,
  colours: { navy2: '#23293f', gold1: '#ffcd47', ink1: '#20223a' },
};

/** After dark: the same inks under a blue one, and every light on. */
export const DUSK: Palette = {
  name: 'dusk',
  lightsOn: true,
  colours: { navy2: '#121835', gold1: '#e8ae4c', ink1: '#12132a' },
};
