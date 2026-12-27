import type { GameSound } from '../audio/gameSound';
import { h } from './dom';

export interface SoundControls {
  /** The little speaker for a corner: one tap for quiet, one more for sound. */
  readonly corner: HTMLButtonElement;
  /** The Menu's own panel, with everything there is to choose. */
  readonly panel: HTMLElement;
}

const SVG = 'http://www.w3.org/2000/svg';

function drawn(tag: string, attrs: Record<string, string>): SVGElement {
  const el = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
  return el;
}

/** A speaker as the prints would cut one, with its sound coming out of it or a stroke through it. */
function speaker(): SVGElement {
  const el = drawn('svg', { viewBox: '0 0 28 28', 'aria-hidden': 'true', focusable: 'false' });
  el.append(
    drawn('path', { class: 'horn', d: 'M3 10.5h5.2L15 4.6v18.8l-6.8-5.9H3z' }),
    drawn('path', { class: 'heard', d: 'M18.6 10.2q2.6 3.8 0 7.6M22.2 7q4.8 7 0 14' }),
    drawn('path', { class: 'hushed', d: 'M18.8 10.4l6.6 7.2M25.4 10.4l-6.6 7.2' }),
  );
  return el;
}

/** Made once and kept: whichever of them is touched, the others follow. */
export function soundControls(sound: GameSound): SoundControls {
  const corner = h(
    'button',
    {
      class: 'sound-corner',
      attrs: { type: 'button', role: 'switch', 'aria-label': 'Sound' },
      on: { click: () => change({ on: !sound.settings.on }) },
    },
    [speaker()],
  );

  const toggle = (label: string, onClick: () => void): [HTMLButtonElement, HTMLElement] => {
    const state = h('span', { class: 'switch-state' });
    const el = h(
      'button',
      {
        class: 'btn switch',
        attrs: { type: 'button', role: 'switch', 'data-sound': label },
        on: { click: onClick },
      },
      [h('span', { text: label }), state],
    );
    return [el, state];
  };
  const [on, onState] = toggle('Sound', () => change({ on: !sound.settings.on }));
  const [places, placesState] = toggle('Background sounds', () =>
    change({ places: !sound.settings.places }),
  );
  const volume = h('input', {
    class: 'volume',
    attrs: { type: 'range', min: '0', max: '100', step: '5', id: 'sound-volume' },
    on: {
      input: () => change({ volume: Number(volume.value) / 100 }),
      // Heard once let go of, so there is something to judge it by.
      change: () => sound.play('coins'),
    },
  });

  const panel = h('section', { class: 'panel stack', attrs: { 'data-sound-panel': '' } }, [
    h('h2', { text: 'Sound' }),
    on,
    h('label', { class: 'volume-row', attrs: { for: 'sound-volume' } }, [
      h('span', { text: 'Volume' }),
      volume,
    ]),
    places,
    h('p', {
      class: 'muted',
      text: 'The sea, the woods, the fire: wherever you are. A phone switched to silent keeps the game quiet too.',
    }),
  ]);

  const show = (): void => {
    const { on: heard, volume: loud, places: around } = sound.settings;
    const say = (el: HTMLElement, state: HTMLElement | null, value: boolean): void => {
      el.setAttribute('aria-checked', String(value));
      if (state) state.textContent = value ? 'On' : 'Off';
    };
    say(corner, null, heard);
    say(on, onState, heard);
    say(places, placesState, around);
    places.disabled = !heard;
    volume.disabled = !heard;
    volume.value = String(Math.round(loud * 100));
  };
  const change = (next: Parameters<GameSound['choose']>[0]): void => {
    sound.choose(next);
    show();
  };
  show();
  return { corner, panel };
}
