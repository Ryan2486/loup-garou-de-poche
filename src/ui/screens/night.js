// Nuit : mode « Le narrateur désigne » et mode « Le téléphone tourne ».
import { ROLES, WOLFCARDS } from '../../roles.js';
import { S } from '../../state.js';
import {
  P,
  alive,
  holder,
  holders,
  isWolf,
  hasPower,
  roleLabel,
  nm,
  nonWolves,
  whiteNight,
  nightVictim,
  resolveWolves,
  NSTEPS,
  actKind,
  campOf,
} from '../../rules.js';
import { esc, av, grid, faces, script, roleCard, smallCard, infoBoxes, header } from '../helpers.js';

/* Panneaux partagés */
function voleurPanel() {
  const [a, b] = S.extra,
    bothW = WOLFCARDS.includes(a) && WOLFCARDS.includes(b);
  return `<div class="choice">${[a, b].map((r, i) => `<button class="btn" data-a="steal" data-v="${i}"><span class="camp ${ROLES[r].camp}">${ROLES[r].camp === 'loups' ? 'Loups' : ROLES[r].camp === 'solo' ? 'Solitaire' : 'Village'}</span><br>Prendre ${ROLES[r].name}</button>`).join('')}</div>
${bothW ? `<p class="hint">Les deux cartes sont des loups : tu dois en prendre une.</p>` : `<button class="btn ghost" data-a="steal" data-v="keep">Rester Voleur (simple villageois)</button>`}`;
}
function witchPanel(you) {
  const victim = nightVictim(),
    v = victim ? P(victim) : null;
  let h = '';
  h += v
    ? `<div class="death">${av(v)}<div><span class="eyebrow">Victime de la meute</span><br><b>${esc(v.name)}${v.id === you ? ' (toi)' : ''}</b></div></div>`
    : `<p class="muted">La meute n’a attaqué personne.</p>`;
  if (S.witch.heal && v)
    h += `<div class="rolerow"><div class="info"><b>Potion de vie</b><span class="small muted">Sauver ${esc(v.name)}</span></div><button class="tog ${S.heal ? 'on' : ''}" data-a="heal" aria-label="Potion de vie" aria-pressed="${S.heal}"></button></div>`;
  else if (!S.witch.heal) h += `<p class="small muted">Potion de vie déjà utilisée.</p>`;
  if (S.witch.poison)
    h += `<div class="stack"><b>Potion de mort</b><span class="small muted">Touche un joueur pour l’empoisonner, ou laisse vide.</span>${grid(alive().filter((p) => p.id !== you))}</div>`;
  else h += `<p class="small muted">Potion de mort déjà utilisée.</p>`;
  return h;
}
function wolfNames() {
  return alive()
    .filter(isWolf)
    .map((w) => esc(w.name) + (w.infected ? ' (infecté)' : w.role !== 'loup' ? ' (' + roleLabel(w) + ')' : ''))
    .join(', ');
}

/* Reconnaissance : le narrateur tapote les épaules, ou le téléphone fait le tour de tous les joueurs. */
const INFO_INTRO = {
  lovers: 'Cupidon se rendort. Les amoureux vont maintenant se reconnaître.',
  family: 'Les sœurs et les frères vont maintenant se reconnaître.',
  charmed: 'Le joueur de flûte se rendort. Les charmés vont maintenant se reconnaître.',
};
function infoFor(kind, p) {
  if (kind === 'lovers') {
    if (S.lovers && S.lovers.includes(p.id)) {
      const o = P(S.lovers.find((x) => x !== p.id));
      return `<div class="lover">${av(o, 'lg')}<p><b>Tu es amoureux de ${esc(o.name)}.</b> Si l’un de vous meurt, l’autre meurt de chagrin.${campOf(o) !== campOf(p) ? ' Vous n’êtes pas du même camp : vous gagnez si vous êtes les deux derniers survivants.' : ''}</p></div>`;
    }
    return `<div class="panel"><h3>Pas de flèche pour toi</h3><p class="muted">Cupidon ne t’a pas choisi : tu n’es pas amoureux.</p></div>`;
  }
  if (kind === 'family') {
    if (p.role === 'soeurs' || p.role === 'freres') {
      const fam = S.players.filter((q) => q.role === p.role && q.id !== p.id);
      return `<div class="panel"><h3>${p.role === 'soeurs' ? 'Ta sœur' : 'Tes frères'}</h3>${faces(fam)}</div>`;
    }
    return `<div class="panel"><h3>Pas de famille ici</h3><p class="muted">Tu n’as ni sœur ni frère dans ce village.</p></div>`;
  }
  if (p.charmed) {
    const ch = alive().filter((q) => q.charmed && q.id !== p.id);
    return `<div class="panel"><h3>Tu es charmé</h3><p class="muted">Le joueur de flûte t’a envoûté. Tu restes dans ton camp.</p>${ch.length ? `<span class="eyebrow">Les autres charmés</span>${faces(ch)}` : ''}</div>`;
  }
  return `<div class="panel"><h3>Pas charmé</h3><p class="muted">La flûte ne t’a pas atteint.</p></div>`;
}
function recog(kind, tapHtml) {
  const I = S.info;
  if (I) {
    if (I.stage === 'end')
      return `${script('Tout le monde a regardé. Rendez le téléphone au narrateur, puis refermez les yeux.')}<button class="btn primary" data-a="next">Continuer la nuit</button>`;
    const p = P(I.order[I.i]);
    if (I.stage === 'cover')
      return `<div class="cover"><span class="eyebrow">Passage ${I.i + 1} sur ${I.order.length}</span>${av(p, 'xl')}<h2>Donne le téléphone à ${esc(p.name)}</h2><p class="muted">Ne regarde pas l’écran pendant que tu le passes.</p></div><button class="btn primary" data-a="infoGo">Je suis ${esc(p.name)}</button>`;
    return `${infoFor(kind, p)}<button class="btn primary" data-a="infoHide">Cacher et passer</button>`;
  }
  if (S.sub === 'tap') return tapHtml;
  return `${script(INFO_INTRO[kind])}<div class="stack"><b>Comment les prévenir ?</b>
<button class="opt" data-a="infoTap"><span class="dot"></span><span><b>Je me déplace et je tapote</b><span class="small muted">Le narrateur touche l’épaule des joueurs concernés, qui ouvrent les yeux et se reconnaissent.</span></span></button>
<button class="opt" data-a="infoPass"><span class="dot"></span><span><b>Faire tourner le téléphone</b><span class="small muted">Chaque joueur prend le téléphone à son tour et voit en secret s’il est concerné. Tout le monde le tient, donc personne ne devine rien.</span></span></button></div>`;
}

/* Mode narrateur : une étape à la fois */
function nightNarr() {
  const st = NSTEPS[S.step];
  const btn = (a, l, ok) => `<button class="btn primary" data-a="${a}" ${ok === false ? 'disabled' : ''}>${l}</button>`;
  const one = S.sel.length === 1;
  switch (st) {
    case 'intro':
      return `${script('Le village s’endort. Tout le monde ferme les yeux.', 'Attends que tous les yeux soient fermés.')}${btn('next', 'Continuer')}`;
    case 'voleur': {
      const v = S.sub ? P(S.sub) : holder('voleur');
      if (S.sub)
        return `${script('Voleur, rendors-toi.')}${smallCard(v, esc(v.name) + ' est maintenant')}${btn('next', 'Continuer')}`;
      return `${script('Voleur, réveille-toi. Voici les deux cartes restées hors jeu. Veux-tu échanger ton rôle ?', 'Montre l’écran au Voleur (' + esc(v.name) + ').')}${voleurPanel()}`;
    }
    case 'cupid':
      return `${script('Cupidon, réveille-toi. Désigne les deux joueurs qui tomberont amoureux.')}${grid(alive())}${btn('cupidOk', 'Unir ces deux joueurs', S.sel.length === 2)}`;
    case 'lovers':
      return recog(
        'lovers',
        `${script('Cupidon se rendort. Je touche l’épaule des amoureux. Amoureux, ouvrez les yeux, reconnaissez-vous, puis rendormez-vous.', 'Rappel : tu peux aussi faire tourner le téléphone.')}${faces(S.lovers.map(P))}${btn('next', 'Continuer')}`,
      );
    case 'family': {
      const s = holders('soeurs'),
        f = holders('freres');
      return recog(
        'family',
        `${script((s.length > 1 ? 'Les deux sœurs se réveillent et se reconnaissent. ' : '') + (f.length > 1 ? 'Les trois frères se réveillent et se reconnaissent. ' : '') + 'Puis ils se rendorment.')}${s.length > 1 ? `<span class="eyebrow">Sœurs</span>${faces(s)}` : ''}${f.length > 1 ? `<span class="eyebrow">Frères</span>${faces(f)}` : ''}${btn('next', 'Continuer')}`,
      );
    }
    case 'enfant': {
      const e = holder('enfant');
      return `${script('Enfant sauvage, réveille-toi. Choisis ton modèle.')}${grid(alive().filter((p) => p.id !== e.id))}${btn('enfantOk', 'Choisir ce modèle', one)}`;
    }
    case 'chien':
      return `${script('Chien-Loup, réveille-toi. Veux-tu rester fidèle au village, ou rejoindre les loups ?')}<div class="choice"><button class="btn" data-a="chien" data-v="village">Chien du village</button><button class="btn danger" data-a="chien" data-v="loups">Loup-garou</button></div>`;
    case 'guard':
      return `${script('Salvateur, réveille-toi. Quel joueur veux-tu protéger cette nuit ?')}${grid(alive(), { dis: (p) => p.id === S.guardLast })}${S.guardLast ? `<p class="hint">${nm(S.guardLast)} a été protégé la nuit dernière.</p>` : ''}${btn('guardOk', 'Protéger', one)}`;
    case 'seer': {
      const s = holder('voyante');
      if (S.sub)
        return `${script('Voyante, voici le rôle de ce joueur.', 'Montre l’écran à la Voyante, ou fais-lui le signe convenu.')}${smallCard(P(S.sub))}${btn('next', 'La Voyante se rendort')}`;
      return `${script('Voyante, réveille-toi. De quel joueur veux-tu connaître le rôle ?')}${grid(alive(), { dis: (p) => p.id === s.id })}${btn('seerOk', 'Révéler le rôle', one)}`;
    }
    case 'fox': {
      const f = holder('renard');
      if (S.sub != null)
        return `${script(S.sub ? 'Renard, ton flair est bon : il y a au moins un loup parmi ces trois joueurs.' : 'Renard, aucun loup parmi eux. Tu perds ton flair.', 'Fais le signe convenu au Renard (pouce levé ou baissé).')}<div class="banner ${S.sub ? 'loups' : 'village'}"><h2>${S.sub ? 'Un loup rôde' : 'Aucun loup'}</h2></div>${btn('next', 'Le Renard se rendort')}`;
      return `${script('Renard, réveille-toi. Désigne trois joueurs à flairer.')}${grid(alive().filter((p) => p.id !== f.id))}${btn('foxOk', 'Flairer', S.sel.length === Math.min(3, alive().length - 1))}`;
    }
    case 'judge':
      return `${script('Juge bègue, réveille-toi. Veux-tu qu’il y ait deux votes demain ? Fais-moi signe.')}<div class="choice"><button class="btn" data-a="judge" data-v="0">Non</button><button class="btn primary" data-a="judge" data-v="1">Oui, deux votes</button></div>`;
    case 'wolves':
      return `${script('Loups-Garous, réveillez-vous. Reconnaissez-vous, et choisissez ensemble votre victime.')}<p class="hint">Meute en vie : ${wolfNames()}.${holder('petitefille') && hasPower(holder('petitefille')) ? ' La Petite Fille peut entrouvrir les yeux pour espionner.' : ''}</p>${grid(nonWolves())}${btn('wolfOk', 'La meute dévore ce joueur', one)}`;
    case 'infect':
      return `${script('Infect Père des Loups, veux-tu infecter la victime plutôt que la dévorer ?')}<p class="hint">Victime : ${nm(S.acts.wolfFinal)}. Si oui, touche son épaule : elle rejoint la meute dès la nuit prochaine.</p><div class="choice"><button class="btn" data-a="infect" data-v="0">Non</button><button class="btn danger" data-a="infect" data-v="1">Infecter</button></div>`;
    case 'gml':
      return `${script('Grand Méchant Loup, réveille-toi. Choisis une seconde victime.')}${grid(nonWolves().filter((p) => p.id !== S.acts.wolfFinal))}${btn('gmlOk', 'Dévorer', one)}<button class="btn ghost" data-a="next">Pas de seconde victime</button>`;
    case 'white': {
      const w = holder('loupblanc');
      return `${script('Loup Blanc, réveille-toi. Veux-tu dévorer un autre loup ?')}${grid(alive().filter((p) => isWolf(p) && p.id !== w.id))}${btn('whiteOk', 'Dévorer ce loup', one)}<button class="btn ghost" data-a="next">Personne</button>`;
    }
    case 'witch':
      return `${script('Sorcière, réveille-toi. Voici la victime des loups. Veux-tu la sauver ? Veux-tu tuer quelqu’un ?', 'Désigne la victime du doigt à la Sorcière.')}${witchPanel(holder('sorciere').id)}${btn('witchOk', 'La Sorcière se rendort')}`;
    case 'raven':
      return `${script('Corbeau, réveille-toi. Sur qui veux-tu jeter ta malédiction ?')}${grid(alive().filter((p) => p.id !== holder('corbeau').id))}${btn('ravenOk', 'Marquer ce joueur', one)}<button class="btn ghost" data-a="next">Personne</button>`;
    case 'flute': {
      const f = holder('flutiste');
      return `${script('Joueur de flûte, réveille-toi. Choisis deux joueurs à charmer.')}${grid(alive().filter((p) => p.id !== f.id && !p.charmed))}${btn('fluteOk', 'Charmer', S.sel.length === Math.min(2, alive().filter((p) => p.id !== f.id && !p.charmed).length))}`;
    }
    case 'charmed':
      return recog(
        'charmed',
        `${script('Je touche l’épaule des nouveaux charmés. Tous les charmés, ouvrez les yeux, reconnaissez-vous, puis rendormez-vous.')}${faces(alive().filter((p) => p.charmed))}${btn('next', 'Continuer')}`,
      );
    case 'dawn':
      return `${script('La nuit se termine. Gardez les yeux fermés encore un instant.')}${btn('dawn', 'Le jour se lève')}`;
  }
  return btn('next', 'Continuer');
}

/* Mode téléphone tournant */
function nightPass() {
  if (S.np === 'intro') {
    return `${script('Le village s’endort. Le téléphone va passer de main en main. Quand c’est ton tour, regarde l’écran en secret, fais ton choix, puis passe-le au joueur affiché.', 'Tout le monde reçoit le téléphone, même sans pouvoir. Ne regardez pas l’écran des autres.')}
${S.passes.length > 1 ? `<p class="hint">Première nuit : le téléphone fera deux tours de table.</p>` : ''}
<button class="btn primary" data-a="passStart">Lancer le tour de nuit</button>`;
  }
  if (S.np === 'end')
    return `${header()}<div class="cover"><span class="eyebrow">Tout le monde a joué</span><h2>Rends le téléphone au narrateur</h2></div>${script('Le jour se lève.')}<button class="btn primary" data-a="dawn">Je suis le narrateur : annoncer le matin</button>`;
  const t = S.turns[S.ti],
    p = P(t.pid);
  if (S.tstage === 'cover') {
    const lbl = S.passes.length > 1 ? ` · tour ${S.pi + 1} sur ${S.passes.length}` : '';
    return `${header()}<div class="cover"><span class="eyebrow">Passage ${S.ti + 1} sur ${S.turns.length}${lbl}</span>${av(p, 'xl')}<h2>Donne le téléphone à ${esc(p.name)}</h2><p class="muted">Ne regarde pas l’écran pendant que tu le passes.</p></div>
<button class="btn primary" data-a="turnGo">Je suis ${esc(p.name)}</button>`;
  }
  return header() + passAct(p, S.sub === 'stolen' ? 'voleur' : actKind(p, t.pass));
}
function passAct(p, kind) {
  const ib = infoBoxes(p),
    hide = `<p class="small muted">Après validation, l’écran se cache tout seul.</p>`;
  const ok = (l, cond) =>
    `<button class="btn primary" data-a="actOk" ${cond === false ? 'disabled' : ''}>${l}</button>`;
  const one = S.sel.length === 1;
  switch (kind) {
    case 'voleur':
      if (S.sub)
        return `${roleCard(p, 'Tu es maintenant')}<button class="btn primary" data-a="turnDone">${actKind(p, S.turns[S.ti].pass) !== 'dummy' ? 'Continuer' : 'Cacher et passer'}</button>`;
      return `<h2>Voleur</h2><p>Voici les deux cartes hors jeu. Échange ton rôle si tu veux.</p>${voleurPanel()}`;
    case 'cupid':
      return `${ib}<h2>Cupidon</h2><p>Choisis les deux amoureux. Tu peux te choisir.</p>${grid(alive())}${ok('Unir ces deux joueurs', S.sel.length === 2)}${hide}`;
    case 'enfant':
      return `${ib}<h2>Enfant sauvage</h2><p>Choisis ton modèle. S’il meurt, tu deviendras loup-garou.</p>${grid(alive().filter((q) => q.id !== p.id))}${ok('Choisir ce modèle', one)}${hide}`;
    case 'chien':
      return `${ib}<h2>Chien-Loup</h2><p>Quel camp choisis-tu ?</p><div class="choice"><button class="btn" data-a="chien" data-v="village">Chien du village</button><button class="btn danger" data-a="chien" data-v="loups">Loup-garou</button></div>`;
    case 'guard':
      return `${ib}<h2>Salvateur</h2><p>Qui protèges-tu des loups cette nuit ?</p>${grid(alive(), { dis: (q) => q.id === S.guardLast })}${ok('Protéger', one)}${hide}`;
    case 'seer':
      if (S.sub) return `${smallCard(P(S.sub))}<button class="btn primary" data-a="turnDone">J’ai vu, cacher</button>`;
      return `${ib}<h2>Voyante</h2><p>De quel joueur veux-tu connaître le rôle ?</p>${grid(alive(), { dis: (q) => q.id === p.id })}${ok('Révéler son rôle', one)}`;
    case 'fox':
      if (S.sub != null)
        return `<div class="banner ${S.sub ? 'loups' : 'village'}"><span class="eyebrow">Ton flair</span><h2>${S.sub ? 'Un loup rôde' : 'Aucun loup'}</h2><p class="muted">${S.sub ? 'Au moins un des trois est un loup-garou.' : 'Aucun des trois n’est un loup. Tu perds ton pouvoir.'}</p></div><button class="btn primary" data-a="turnDone">J’ai compris, cacher</button>`;
      return `${ib}<h2>Renard</h2><p>Choisis trois joueurs à flairer.</p>${grid(alive().filter((q) => q.id !== p.id))}${ok('Flairer', S.sel.length === Math.min(3, alive().length - 1))}`;
    case 'judge':
      return `${ib}<h2>Juge bègue</h2><p>Veux-tu utiliser ton pouvoir ? Demain, il y aura alors deux votes d’affilée. Une seule fois dans la partie.</p><div class="rolerow"><div class="info"><b>Deux votes demain</b></div><button class="tog ${S.flag ? 'on' : ''}" data-a="flag" aria-label="Deux votes demain" aria-pressed="${S.flag}"></button></div>${ok('Valider')}${hide}`;
    case 'wolf': {
      const mates = alive().filter((q) => isWolf(q) && q.id !== p.id);
      const votes = Object.entries(S.acts.wolfVotes).filter(([w]) => w !== p.id);
      let extra = '';
      if (p.role === 'infect' && !S.infectUsed)
        extra += `<div class="rolerow"><div class="info"><b>Infecter la victime</b><span class="small muted">Au lieu de mourir, la victime de la meute devient loup. Une seule fois.</span></div><button class="tog ${S.flag ? 'on' : ''}" data-a="flag" aria-label="Infecter" aria-pressed="${S.flag}"></button></div>`;
      if (p.role === 'gml' && !S.wolfDied)
        extra += `<div class="stack"><b>Ta seconde victime</b><span class="small muted">Optionnelle, tant qu’aucun loup n’est mort.</span>${grid(nonWolves(), { act: 'pick2', sel: S.sel2 })}</div>`;
      if (p.role === 'loupblanc' && whiteNight() && mates.length)
        extra += `<div class="stack"><b>Dévorer un loup</b><span class="small muted">Optionnel. Une nuit sur deux.</span>${grid(mates, { act: 'pick2', sel: S.sel2 })}</div>`;
      return `${ib}<h2 style="color:var(--wolf)">${p.role === 'loup' || p.infected || p.wild ? 'Loup-Garou' : roleLabel(p)}</h2>
${mates.length ? `<div class="stack"><span class="eyebrow">Ta meute</span>${faces(mates)}</div>` : `<p class="muted">Tu chasses seul.</p>`}
${votes.length ? `<p class="small">${votes.map(([w, v]) => `${nm(w)} veut dévorer <b>${nm(v)}</b>`).join(' · ')}</p>` : mates.length ? `<p class="small muted">Tu votes avant les autres. La victime est celle qui reçoit le plus de voix ; en cas d’égalité, le sort tranche.</p>` : ''}
<p>Qui dévores-tu cette nuit ?</p>${grid(nonWolves())}${extra}${ok('Dévorer', one || !nonWolves().length)}${hide}`;
    }
    case 'witch':
      resolveWolves();
      return `${ib}<h2>Sorcière</h2>${witchPanel(p.id)}${ok('Valider et cacher')}`;
    case 'raven':
      return `${ib}<h2>Corbeau</h2><p>Qui reçoit ta marque (deux voix contre lui demain) ? Tu peux ne marquer personne.</p>${grid(alive().filter((q) => q.id !== p.id))}${ok(S.sel.length ? 'Marquer' : 'Ne marquer personne')}${hide}`;
    case 'flute': {
      const c = alive().filter((q) => q.id !== p.id && !q.charmed);
      return `${ib}<h2>Joueur de flûte</h2><p>Charme deux joueurs.</p>${grid(c)}${ok('Charmer', S.sel.length === Math.min(2, c.length))}${hide}`;
    }
    case 'spy':
      if (S.sub)
        return S.sub === 'caught'
          ? `<div class="banner loups"><h2>Repérée !</h2><p class="muted">Les loups t’ont vue espionner. Ils viendront pour toi au lever du jour… sauf si quelqu’un te protège.</p></div><button class="btn primary" data-a="turnDone">Cacher</button>`
          : `${smallCard(P(S.sub), 'Tu aperçois')}<button class="btn primary" data-a="turnDone">J’ai vu, cacher</button>`;
      return `${ib}<h2>Petite Fille</h2><p>Veux-tu espionner les loups ? Deux fois sur trois, tu aperçois l’un d’eux. Une fois sur trois, ils te repèrent et te dévorent à la place de leur victime.</p><div class="choice"><button class="btn" data-a="spy" data-v="0">Dormir</button><button class="btn danger" data-a="spy" data-v="1">Espionner</button></div>`;
    default:
      return `${ib}<h2>Tu dors</h2><p class="muted">Pas d’action pour toi ${S.passes[S.pi] === 1 ? 'pendant ce tour' : 'cette nuit'}. Pour que personne ne devine ton rôle, touche la photo d’un joueur que tu soupçonnes, puis valide.</p>${grid(alive().filter((q) => q.id !== p.id))}${ok('Valider', one)}${hide}`;
  }
}

export const night = () => {
  if (S.mode === 'narr') return header() + `<h2>Nuit ${S.night}</h2>` + nightNarr();
  if (S.np === 'intro') return header() + `<h2>Nuit ${S.night}</h2>` + nightPass();
  return nightPass();
};
