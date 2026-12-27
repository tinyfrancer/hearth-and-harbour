import '@fontsource/alegreya/latin-700-italic.css';
import '@fontsource/alegreya/latin-800.css';
import '@fontsource/alegreya/latin-900.css';
import '@fontsource/alegreya-sans/latin-500.css';
import '@fontsource/alegreya-sans/latin-700.css';
import '@fontsource/alegreya-sans/latin-800.css';
import './ui/styles.css';
import './art/art.css';
import './scene/scene.css';
import './ink/ink.css';
import { SoundBoard } from './audio/soundBoard';
import { soundSettings } from './audio/gameSound';
import { CONTENT } from './data';
import { LocalStorageSaveService } from './persistence/LocalStorageSaveService';
import { LocalStoragePrefs } from './persistence/Prefs';
import { mountApp } from './ui/app';

const prefs = new LocalStoragePrefs();
const speaker = new SoundBoard(soundSettings(prefs));
const app = mountApp(document.getElementById('app')!, {
  saves: new LocalStorageSaveService(),
  content: CONTENT,
  now: () => Date.now(),
  prefs,
  title: true,
  speaker,
});

// No browser makes a sound before the page is touched, and an iPhone takes
// its sound away after a call or a lock: every touch starts it if it is not
// going. Heard on the way down, so it is started before what was tapped plays.
for (const touch of ['touchend', 'pointerup', 'click', 'keydown'])
  window.addEventListener(touch, () => speaker.wake(), { capture: true, passive: true });

// The game moves once a frame. A hidden page gets no frames; the first one
// back carries the whole gap, which `advance` takes in one step.
const frame = (): void => {
  app.tick();
  requestAnimationFrame(frame);
};
requestAnimationFrame(frame);

// A phone gives no warning before it drops a page, so the moment it is hidden
// is the last sure chance to write. `pagehide` covers the browsers that close
// without hiding first.
document.addEventListener('visibilitychange', () => {
  const hidden = document.visibilityState === 'hidden';
  speaker.hide(hidden);
  if (hidden) app.save();
});
window.addEventListener('pagehide', () => app.save());

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js');
  });
}
