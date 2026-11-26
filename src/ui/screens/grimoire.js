// Grimoire du narrateur (superposé à l’écran public) : tous les rôles et le journal.
import { ROLES } from '../../roles.js';
import { S } from '../../state.js';
import { campOf, roleLabel, nm } from '../../rules.js';
import { esc, av } from '../helpers.js';

export function grimoire() {
  if (S.grim === 1)
    return `<div class="overlay"><div class="app"><div class="cover"><span class="eyebrow">Réservé au narrateur</span><h2>Cache l’écran aux joueurs</h2><p class="muted">Le grimoire montre tous les rôles.</p></div><button class="btn primary" data-a="grimOpen">Ouvrir le grimoire</button><button class="btn ghost" data-a="grimClose">Annuler</button></div></div>`;
  if (S.grim === 3)
    return `<div class="overlay"><div class="app"><div class="cover"><h2>Abandonner la partie ?</h2><p class="muted">La partie en cours sera perdue.</p></div><button class="btn danger" data-a="quit">Abandonner</button><button class="btn ghost" data-a="grimOpen">Retour au grimoire</button></div></div>`;
  const tg = (c, t) => `<span class="tg ${c}">${t}</span>`;
  return `<div class="overlay"><div class="app"><div class="top"><span class="mark">Grimoire</span><button class="mini" data-a="grimClose">Fermer</button></div>
<div class="gtable">${S.players.map((p) => `<div class="grow ${p.alive ? '' : 'dead'}">${av(p, 'sm')}<div class="info"><b>${esc(p.name)}</b><div class="tags"><span class="camp ${campOf(p)}">${roleLabel(p)}</span>${p.alive ? '' : tg('', 'mort')}${S.captain === p.id ? tg('', 'capitaine') : ''}${S.lovers && S.lovers.includes(p.id) ? tg('rose', '♥ amoureux') : ''}${p.charmed ? tg('', 'charmé') : ''}${p.role === 'ancien' && p.ancienLife === 0 ? tg('', 'vie de réserve utilisée') : ''}${p.idiotRevealed ? tg('', 'révélé') : ''}${p.model ? tg('', 'modèle : ' + nm(p.model)) : ''}${p.lost ? tg('', 'flair perdu') : ''}${p.group ? tg('', 'clan ' + p.group) : ''}</div></div></div>`).join('')}</div>
<div class="panel small"><span>Sorcière : potion de vie ${S.witch.heal ? 'disponible' : 'utilisée'}, potion de mort ${S.witch.poison ? 'disponible' : 'utilisée'}.</span>${S.guardLast ? `<span>Salvateur : a protégé ${nm(S.guardLast)} la nuit dernière.</span>` : ''}${S.extra.length ? `<span>Cartes hors jeu : ${S.extra.map((r) => ROLES[r].name).join(', ')}.</span>` : ''}${S.infectUsed ? '<span>Infection déjà utilisée.</span>' : ''}${S.judgeUsed ? '<span>Juge bègue : pouvoir utilisé.</span>' : ''}${S.powersLost ? '<span class="warn">Les villageois ont perdu leurs pouvoirs.</span>' : ''}</div>
${S.log.length ? `<div class="panel"><b>Journal</b><ol class="log">${S.log.map((l) => `<li>${esc(l)}</li>`).join('')}</ol></div>` : ''}
<button class="btn danger" data-a="grimQuit">Abandonner la partie</button></div></div>`;
}
