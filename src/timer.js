// Chrono du débat.
import { S } from './state.js';

/** Secondes -> « m:ss ». */
export const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, '0')}`;
/** Secondes restantes (le chrono peut tourner ou être en pause). */
export function timeLeft() {
  const t = S.timer;
  return t.endAt ? Math.max(0, (t.endAt - Date.now()) / 1000) : t.left;
}
