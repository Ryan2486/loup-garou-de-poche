// Monte une instance neuve de l’application dans le document jsdom de vitest.
import { vi } from 'vitest';

/** Générateur congruentiel (déterministe) identique à celui du harnais d’origine. */
export function lcg(seed) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

const realRandom = Math.random;

/**
 * Recharge tous les modules de l’appli sur un #app vierge.
 * `seed` rend Math.random déterministe pour la partie ; appeler `unmount()` ensuite.
 */
export async function mount({ seed } = {}) {
  document.body.innerHTML = '<div id="app" class="app"></div>';
  try {
    localStorage.clear();
  } catch (e) {
    /* ignore */
  }
  window.scrollTo = () => {};
  Math.random = seed != null ? lcg(seed) : realRandom;
  const errs = [];
  const onError = (e) => {
    errs.push(String((e.error && e.error.stack) || e.message));
    e.preventDefault();
  };
  window.addEventListener('error', onError);
  vi.resetModules();
  await import('../src/main.js');
  const LG = window.__LG;
  return {
    LG,
    A: LG.A,
    app: document.getElementById('app'),
    errs,
    unmount() {
      window.removeEventListener('error', onError);
      Math.random = realRandom;
    },
  };
}
