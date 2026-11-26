// Voix du narrateur (synthèse vocale) et vibration.

/** Texte du narrateur affiché à l’écran courant, et dernière annonce lue. */
export const narration = { current: '', lastSaid: '' };

export function speak(t) {
  try {
    if (!t || !('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t);
    u.lang = 'fr-FR';
    u.rate = 0.95;
    u.pitch = 0.9;
    speechSynthesis.speak(u);
  } catch (e) {
    /* non supporté */
  }
}
export function vibrate(ms) {
  try {
    navigator.vibrate && navigator.vibrate(ms);
  } catch (e) {
    /* non supporté */
  }
}
