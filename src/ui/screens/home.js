// Accueil.
import { ROLES } from '../../roles.js';
import { getSaved } from '../../state.js';

export const home = () => {
  const saved = getSaved();
  return `
<div class="hero"><div class="moon"></div><h1>Loup-Garou<span>de poche</span></h1>
<p class="lede">Un seul téléphone, un narrateur, et un village qui ne dort que d’un œil.</p></div>
<div class="stack">
${saved ? `<button class="btn primary" data-a="resume">Reprendre la partie en cours</button>` : ''}
<button class="btn ${saved ? '' : 'primary'}" data-a="new">Nouvelle partie</button>
<button class="btn ghost" data-a="go" data-v="rules">Règles et ${Object.keys(ROLES).length} rôles</button>
</div>
<div class="panel how"><span class="eyebrow">Comment ça se joue</span><ol>
<li><p><b>Le narrateur prépare la partie.</b> Il choisit le nombre de joueurs ; le jeu propose une composition.</p></li>
<li><p><b>Chaque joueur se prend en photo.</b> Le téléphone tire son rôle au hasard et le lui révèle en secret.</p></li>
<li><p><b>La nuit, le téléphone circule.</b> Le narrateur n’a pas besoin de se déplacer : chacun agit en secret sur l’écran, puis le passe.</p></li>
<li><p><b>Le jour, le village débat et vote.</b> Le téléphone annonce les morts et gère le chrono, le capitaine, les amoureux et le Chasseur.</p></li>
</ol></div>`;
};
