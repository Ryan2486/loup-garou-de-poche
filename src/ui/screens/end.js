// Fin de partie : vainqueur, rôles de chacun et journal.
import { S } from '../../state.js';
import { grid, script, esc, header } from '../helpers.js';

const WIN = {
  village: ['Le village gagne', 'Tous les loups-garous ont été éliminés.'],
  loups: ['Les loups gagnent', 'La meute a dévoré le village.'],
  amoureux: ['Les amoureux gagnent', 'Seuls au monde, ils vivront heureux.'],
  loupblanc: ['Le Loup Blanc gagne', 'Il a dévoré tout le monde, même sa meute.'],
  flutiste: ['Le joueur de flûte gagne', 'Tout le village danse à son air.'],
  sectaire: ['L’Abominable Sectaire gagne', 'Il ne reste que son clan.'],
  ange: ['L’Ange gagne', 'Il voulait mourir tout de suite, et il a réussi.'],
  personne: ['Personne ne gagne', 'Le village est désert.'],
};
export const end = () => {
  const w = S.winner,
    t = WIN[w];
  return `${header()}<div class="banner ${w}"><span class="eyebrow">Fin de partie · ${S.night} nuit${S.night > 1 ? 's' : ''}</span><h2>${t[0]}</h2><p class="muted">${t[1]}</p></div>${script(`${t[0]} ! ${t[1]}`)}
<div class="stack"><span class="eyebrow">Les rôles</span>${grid(S.players, { static: true, role: true, extra: (p) => (S.lovers && S.lovers.includes(p.id) ? '<span class="rl" style="color:var(--rose)">♥ amoureux</span>' : '') })}</div>
<button class="btn primary" data-a="replay">Rejouer avec les mêmes joueurs</button><button class="btn ghost" data-a="new">Nouvelle partie</button>
${S.log.length ? `<details class="panel"><summary><b>Journal de la partie</b></summary><ol class="log">${S.log.map((l) => `<li>${esc(l)}</li>`).join('')}</ol></details>` : ''}`;
};
