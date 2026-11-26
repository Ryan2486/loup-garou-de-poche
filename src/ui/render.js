// Rendu de l’écran courant dans #app.
import { S, save } from '../state.js';
import { narration, speak } from '../speech.js';
import { isPublic } from './helpers.js';
import { V, grimoire } from './screens/index.js';

export function render() {
  narration.current = '';
  let html = (V[S.screen] || V.home)();
  if (S.grim && isPublic()) html += grimoire();
  document.getElementById('app').innerHTML = html;
  // lecture automatique, une seule fois par annonce
  const key = S.screen + '|' + narration.current;
  if (S.tts && narration.current && key !== narration.lastSaid && !S.grim) {
    narration.lastSaid = key;
    speak(narration.current);
  }
  save();
}
export function top() {
  try {
    window.scrollTo(0, 0);
  } catch (e) {
    /* ignore */
  }
}
/** Change d’écran (et vide la sélection). */
export function go(s) {
  S.screen = s;
  S.sel = [];
  S.sel2 = [];
  render();
  top();
}
