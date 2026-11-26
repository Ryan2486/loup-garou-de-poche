// Point d’entrée : styles, délégation d’événements, démarrage.
import './styles.css';
import { ROLES } from './roles.js';
import { S, resetState, loadSaved } from './state.js';
import { winner, isWolf } from './rules.js';
import { A, dawn, runTick } from './actions.js';
import { render } from './ui/render.js';
import { V } from './ui/screens/index.js';

const app = document.getElementById('app');

// Un seul écouteur : chaque bouton porte data-a (action) et éventuellement data-v (valeur).
app.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]');
  if (!b || b.disabled) return;
  const f = A[b.dataset.a];
  if (f) f(b.dataset.v, b);
});

// Saisie du prénom pendant la distribution (sans re-rendu, pour garder le focus).
app.addEventListener('input', (e) => {
  if (e.target.id === 'pname') {
    S.deal.name = e.target.value;
    const r = document.getElementById('revealBtn');
    if (r) r.disabled = !e.target.value.trim();
  }
});
app.addEventListener('keydown', (e) => {
  if (e.target.id === 'pname' && e.key === 'Enter' && e.target.value.trim()) A.reveal();
});

// Selfie : recadré en carré 320 px, stocké en JPEG (data URL).
app.addEventListener('change', (e) => {
  if (e.target.id !== 'photoIn') return;
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  const url = URL.createObjectURL(f),
    img = new Image();
  img.onload = () => {
    const s = 320,
      c = document.createElement('canvas');
    c.width = c.height = s;
    const x = c.getContext('2d');
    const m = Math.min(img.width, img.height);
    x.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, s, s);
    S.deal.photo = c.toDataURL('image/jpeg', 0.78);
    URL.revokeObjectURL(url);
    const n = document.getElementById('pname');
    if (n) S.deal.name = n.value;
    render();
  };
  img.onerror = () => URL.revokeObjectURL(url);
  img.src = url;
});

// Hook de test (inoffensif en jeu).
window.__LG = {
  get S() {
    return S;
  },
  set S(v) {
    resetState(v);
  },
  A,
  V,
  render,
  winner,
  isWolf,
  dawn,
  ROLES,
};

loadSaved();
render();
if (S.screen === 'day' && S.timer.endAt) runTick();
