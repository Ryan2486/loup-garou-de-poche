// Distribution des rôles (photo, prénom, carte) puis récapitulatif.
import { S } from '../../state.js';
import { esc, av, grid, roleCard, header } from '../helpers.js';

export const deal = () => {
  const d = S.deal,
    i = d.i,
    n = S.n;
  if (d.stage === 'cover')
    return `${header()}<div class="cover"><span class="eyebrow">Joueur ${i + 1} sur ${n}</span>
<h2>${i === 0 ? 'Donne le téléphone au premier joueur' : 'Passe le téléphone à ton voisin de gauche'}</h2>
<p class="muted">${i === 0 ? 'Ensuite, le téléphone fera le tour de la table dans le même sens : l’ordre compte pour le Montreur d’Ours et le Chevalier.' : 'Sans regarder l’écran.'}</p></div>
<button class="btn primary" data-a="dealGo">J’ai le téléphone, personne ne regarde</button>`;
  if (d.stage === 'id') {
    const tmp = { name: d.name || '?', photo: d.photo };
    return `${header()}<span class="eyebrow">Joueur ${i + 1} sur ${n}</span><h2>Qui es-tu ?</h2>
<div class="field"><label for="pname" class="small muted">Ton prénom</label><input id="pname" autocomplete="off" maxlength="18" value="${esc(d.name)}" placeholder="Ex. Camille"></div>
<label class="photo" for="photoIn"><input type="file" id="photoIn" accept="image/*" capture="user">${av(tmp, 'lg')}<span><b>${d.photo ? 'Reprendre la photo' : 'Prends-toi en photo'}</b><br><span class="small muted">Ton visage servira à te désigner pendant la partie.</span></span></label>
<button class="btn primary" id="revealBtn" data-a="reveal" ${d.name.trim() ? '' : 'disabled'}>Découvrir mon rôle</button>
<p class="small muted">Ton rôle est tiré au sort par le téléphone. Cache l’écran des autres.</p>`;
  }
  return `${header()}${roleCard(S.players[i])}<button class="btn primary" data-a="hideRole">Cacher mon rôle et passer</button>`;
};

export const dealt = () => `${header()}<h2>Le village est au complet</h2>
<p class="muted">Chacun connaît son rôle. Rendez le téléphone au narrateur.</p>
${grid(S.players, { static: true, pub: true })}
<p class="small muted">${S.mode === 'pass' ? 'Cette nuit, le téléphone passera de main en main. Le narrateur lance le tour puis attend qu’on le lui rende.' : 'Cette nuit, le narrateur appelle chaque rôle et touche sur l’écran le joueur désigné.'}</p>
<button class="btn primary" data-a="startNight">Commencer la première nuit</button>`;
