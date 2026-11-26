// Préparation : nombre de joueurs, mode de nuit, options et composition.
import { ROLES, GROUPS, WOLFCARDS, cardCount, nonVilCards, deckSize } from '../../roles.js';
import { S } from '../../state.js';

export const setup = () => {
  const n = S.n,
    c = S.comp,
    deck = deckSize(c, n),
    vil = deck - nonVilCards(c);
  const wolves = WOLFCARDS.reduce((s, r) => s + cardCount(c, r), 0);
  const errs = [];
  if (vil < 0) errs.push(`Trop de rôles : retire ${-vil} carte${-vil > 1 ? 's' : ''}.`);
  if (wolves < 1) errs.push('Il faut au moins un loup.');
  if (wolves >= n - wolves) errs.push('Il faut moins de loups que d’autres joueurs.');
  const row = (r) =>
    `<div class="rolerow"><div class="info"><b>${ROLES[r].name}${ROLES[r].count ? ` ×${ROLES[r].count}` : ''}</b><span class="small muted">${ROLES[r].desc}</span></div><button class="tog ${c[r] ? 'on' : ''}" data-a="tog" data-v="${r}" aria-label="${ROLES[r].name}" aria-pressed="${!!c[r]}"></button></div>`;
  return `
<div class="top"><button class="mini" data-a="go" data-v="home">← Accueil</button></div>
<h2>Préparer la partie</h2>
<div class="panel"><div class="row"><div><b>Nombre de joueurs</b><p class="small muted">Sans compter le narrateur</p></div>
<div class="stepper"><button data-a="n" data-v="-1" aria-label="Moins">−</button><output>${n}</output><button data-a="n" data-v="1" aria-label="Plus">+</button></div></div></div>
<div class="panel"><b>Déroulement de la nuit</b>
<button class="opt ${S.mode === 'pass' ? 'on' : ''}" data-a="mode" data-v="pass"><span class="dot"></span><span><b>Le téléphone tourne</b><span class="small muted">Le narrateur reste à sa place. Chaque joueur reçoit le téléphone à tour de rôle et agit en secret. Idéal avec des obstacles ou une grande table.</span></span></button>
<button class="opt ${S.mode === 'narr' ? 'on' : ''}" data-a="mode" data-v="narr"><span class="dot"></span><span><b>Le narrateur désigne</b><span class="small muted">Version classique : les joueurs réveillés montrent leur choix du doigt, le narrateur le touche sur l’écran.</span></span></button>
<div class="rolerow"><div class="info"><b>Voix du narrateur</b><span class="small muted">Le téléphone lit les annonces à voix haute</span></div><button class="tog ${S.tts ? 'on' : ''}" data-a="tts" aria-label="Voix du narrateur" aria-pressed="${S.tts}"></button></div>
<div class="rolerow"><div class="info"><b>Élire un capitaine</b><span class="small muted">Le premier jour ; sa voix compte double</span></div><button class="tog ${S.captainOpt ? 'on' : ''}" data-a="capOpt" aria-label="Capitaine" aria-pressed="${S.captainOpt}"></button></div>
${S.captainOpt ? `<div class="choice"><button class="opt ${S.captainPick !== 'hasard' ? 'on' : ''}" data-a="capPick" data-v="choix"><span class="dot"></span><span><b>Le narrateur choisit</b><span class="small muted">À sa guise ou après un vote</span></span></button><button class="opt ${S.captainPick === 'hasard' ? 'on' : ''}" data-a="capPick" data-v="hasard"><span class="dot"></span><span><b>Tirage au sort</b><span class="small muted">Le téléphone désigne le capitaine et son successeur</span></span></button></div>` : ''}
</div>
<div class="panel"><div class="row"><b>Composition</b><button class="mini" style="flex:0 0 auto" data-a="suggest">Conseillée</button><button class="mini" style="flex:0 0 auto" data-a="clearRoles">Vider</button></div>
<div class="secgroup"><span class="eyebrow">Loups-Garous</span>
<div class="rolerow"><div class="info"><b>Loup-Garou</b><span class="small muted">${ROLES.loup.desc}</span></div><div class="stepper"><button data-a="wolf" data-v="-1" aria-label="Moins de loups">−</button><output>${c.loup || 0}</output><button data-a="wolf" data-v="1" aria-label="Plus de loups">+</button></div></div>
${GROUPS[0][1].map(row).join('')}</div>
${GROUPS.slice(1)
  .map((g) => `<div class="secgroup"><span class="eyebrow">${g[0]}</span>${g[1].map(row).join('')}</div>`)
  .join('')}
<div class="rolerow"><div class="info"><b>Villageois</b><span class="small muted">Complètent automatiquement</span></div><output style="font-weight:700;font-size:1.25rem">${Math.max(vil, 0)}</output></div>
${c.voleur ? `<p class="small muted">Avec le Voleur, ${deck} cartes sont mélangées pour ${n} joueurs : deux restent hors jeu.</p>` : ''}
${errs.map((e) => `<p class="warn">${e}</p>`).join('')}
</div>
${S.roster.length ? `<p class="small muted">Les noms et photos de la partie précédente seront proposés à chaque joueur.</p>` : ''}
<button class="btn primary" data-a="startDeal" ${errs.length ? 'disabled' : ''}>Distribuer les rôles</button>`;
};
