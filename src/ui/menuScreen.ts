import type { GameState } from '../core/state';
import { writeSaveExport } from '../persistence/saveFile';
import { button, h } from './dom';
import { importPanel } from './importPanel';
import { copyText, downloadFile } from './saveTransfer';

export interface MenuActions {
  /** Whether the save was written. */
  saveNow(): boolean;
  importSave(state: GameState): void;
  showGallery(): void;
  /** Whoever is here is put by, and the game starts again from the creator. */
  startOver(): void;
  /** Whoever was put by before, or null. */
  putBy: GameState | null;
  /** The one put by comes back, and whoever is here is put by instead. */
  bringBack(): void;
  /** Back to the title screen (the game is saved first). */
  showTitle(): void;
  /** What there is to choose about the sound (`soundControls`). */
  sound: HTMLElement;
}

/**
 * `current` is asked each time a save is written out: the state moves on while
 * this screen is open, and an export must hold the game as it is at the tap.
 */
export function menuScreen(current: () => GameState, actions: MenuActions): HTMLElement {
  const { name } = current();
  const status = h('p', { class: 'muted', attrs: { role: 'status' } });
  const codeOut = h('textarea', {
    class: 'field code',
    attrs: { rows: '3', readonly: '', 'aria-label': 'Your save code', hidden: '' },
  });

  const save = h('section', { class: 'panel stack' }, [
    h('h2', { text: 'Save' }),
    h('p', {
      class: 'muted',
      text: 'The game saves itself on this device. Keep a copy somewhere else now and then.',
    }),
    button('Save now', () => {
      status.textContent = actions.saveNow()
        ? 'Saved.'
        : 'Could not save: this device refused the write.';
    }),
    button('Download save file', () => {
      actions.saveNow();
      const out = writeSaveExport('file', current());
      if (out.kind === 'file') downloadFile(out.fileName, out.text);
      status.textContent = 'Save file sent to your downloads.';
    }),
    button('Copy save code', () => {
      actions.saveNow();
      const out = writeSaveExport('code', current());
      // On screen as well, since the clipboard is refused over plain http.
      codeOut.value = out.text;
      codeOut.hidden = false;
      void copyText(out.text).then((copied) => {
        status.textContent = copied ? 'Save code copied.' : 'Copy the code below by hand.';
      });
    }),
    status,
    codeOut,
  ]);

  const { putBy } = actions;
  const confirmHolder = h('div', { class: 'stack' });
  const asked = (text: string, yes: string, go: () => void): void =>
    confirmHolder.replaceChildren(
      h('p', { text }),
      h('div', { class: 'row' }, [
        button(yes, go, 'danger'),
        button('Cancel', () => confirmHolder.replaceChildren()),
      ]),
    );
  const again = h('section', { class: 'panel stack' }, [
    h('h2', { text: 'Start over' }),
    h('p', {
      class: 'muted',
      text: `Begin again with somebody new. ${name} is put by on this device, and can be brought back from here.`,
    }),
    button(
      'Start over',
      () =>
        asked(
          `Put ${name} by and start again?${putBy ? ` ${putBy.name} was put by before, and will be gone for good.` : ''}`,
          `Put ${name} by`,
          actions.startOver,
        ),
      'danger',
    ),
    ...(putBy
      ? [
          button(`Bring back ${putBy.name}`, () =>
            asked(
              `Bring back ${putBy.name}, and put ${name} by instead?`,
              'Swap them',
              actions.bringBack,
            ),
          ),
        ]
      : []),
    confirmHolder,
  ]);

  return h('div', { class: 'stack' }, [
    button('Title screen', actions.showTitle),
    actions.sound,
    save,
    importPanel({
      replacing: name,
      ...(putBy ? { putBy: putBy.name } : {}),
      onImport: actions.importSave,
    }),
    again,
    h('section', { class: 'panel stack' }, [
      h('h2', { text: 'Workshop' }),
      h('p', { class: 'muted', text: 'Art as it is drawn, before the game has a place for it.' }),
      button('Art gallery', actions.showGallery),
    ]),
    h('p', { class: 'muted version', text: `Candle Coast: Hearth v${__APP_VERSION__}` }),
  ]);
}
