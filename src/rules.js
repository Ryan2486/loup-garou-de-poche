// Logique de jeu, sans DOM : camps, pouvoirs, morts, victoire, résolution de la nuit.
import { ROLES, WOLFCARDS, VILPOW } from './roles.js';
import { S } from './state.js';
import { shuffle, pickRand, esc } from './util.js';

/* ---------- Accès aux joueurs ---------- */
export const P = (id) => S.players.find((p) => p.id === id);
export const alive = () => S.players.filter((p) => p.alive);
export const R = (p) => ROLES[p.role];
export const holder = (r) => alive().find((p) => p.role === r);
export const holders = (r) => alive().filter((p) => p.role === r);
/** Nom échappé d’un joueur (utilisé aussi dans le journal). */
export const nm = (id) => {
  const p = P(id);
  return p ? esc(p.name) : '';
};

/* ---------- Camps et pouvoirs ---------- */
export function isWolf(p) {
  return (
    WOLFCARDS.includes(p.role) ||
    !!p.infected ||
    (p.role === 'chienloup' && p.camp === 'loups') ||
    (p.role === 'enfant' && !!p.wild)
  );
}
export function campOf(p) {
  if (['loupblanc', 'flutiste', 'sectaire'].includes(p.role)) return 'solo';
  if (p.role === 'ange' && !S.angelOver) return 'solo';
  return isWolf(p) ? 'loups' : 'village';
}
export function hasPower(p) {
  return !(S.powersLost && VILPOW.includes(p.role) && !isWolf(p));
}
/** Détenteur vivant du rôle r, s’il a encore son pouvoir. */
export const pw = (r) => {
  const h = holder(r);
  return h && hasPower(h) ? h : null;
};
export function roleLabel(p) {
  let n = R(p).name;
  if (p.infected) n += ' (infecté)';
  if (p.role === 'chienloup' && p.camp) n += p.camp === 'loups' ? ' (loup)' : ' (chien)';
  if (p.role === 'enfant' && p.wild) n += ' (devenu loup)';
  return n;
}
/** Article du rôle (« le », « la », « l’ »…). */
export const art = (p) => {
  const a = R(p).art;
  return a === 'l’' ? 'l’' : a + ' ';
};
/** Voisin vivant suivant dans le sens dir (+1 gauche, -1 droite). */
export function nextAlive(p, dir) {
  const n = S.players.length;
  for (let k = 1; k < n; k++) {
    const q = S.players[(((p.seat + dir * k) % n) + n) % n];
    if (q.alive && q.id !== p.id) return q;
  }
  return null;
}
export const nonWolves = () => alive().filter((p) => !isWolf(p));
/** Le Loup Blanc agit une nuit sur deux (nuits paires). */
export const whiteNight = () => S.night % 2 === 0;

/* ---------- Nuit ---------- */
export function newActs() {
  return {
    wolfVotes: {},
    wolfFinal: null,
    wolfResolved: false,
    guard: null,
    seer: null,
    heal: false,
    poison: null,
    infect: false,
    gml: null,
    white: null,
    raven: null,
    charm: [],
    spyCaught: false,
    done: {},
  };
}
/** Dépouille les votes de la meute (égalité : tirage au sort). */
export function resolveWolves() {
  const a = S.acts;
  if (a.wolfResolved) return a.wolfFinal;
  const t = {};
  Object.values(a.wolfVotes).forEach((v) => {
    if (v && P(v).alive) t[v] = (t[v] || 0) + 1;
  });
  const max = Math.max(0, ...Object.values(t));
  const top = Object.keys(t).filter((k) => t[k] === max);
  a.wolfFinal = top.length ? pickRand(top) : null;
  a.wolfResolved = true;
  if (a.wolfFinal) S.log.push(`Nuit ${S.night} : la meute attaque ${nm(a.wolfFinal)}.`);
  return a.wolfFinal;
}
/** Victime vue par la Sorcière (la Petite Fille si elle a été surprise). */
export function nightVictim() {
  const t = resolveWolves();
  if (S.acts.spyCaught) {
    const pf = alive().find((p) => p.role === 'petitefille');
    if (pf) return pf.id;
  }
  return t;
}

/* Mode narrateur : étapes de la nuit et condition d’apparition */
export const NSTEPS = [
  'intro',
  'voleur',
  'cupid',
  'lovers',
  'family',
  'enfant',
  'chien',
  'guard',
  'seer',
  'fox',
  'judge',
  'wolves',
  'infect',
  'gml',
  'white',
  'witch',
  'raven',
  'flute',
  'charmed',
  'dawn',
];
const NCOND = {
  intro: () => true,
  voleur: () => S.night === 1 && holder('voleur') && !S.voleurDone,
  cupid: () => S.night === 1 && holder('cupidon') && !S.lovers,
  lovers: () => S.night === 1 && S.lovers,
  family: () => S.night === 1 && (holders('soeurs').length > 1 || holders('freres').length > 1),
  enfant: () => S.night === 1 && holder('enfant') && !holder('enfant').model,
  chien: () => S.night === 1 && holder('chienloup') && !holder('chienloup').camp,
  guard: () => pw('salvateur'),
  seer: () => pw('voyante'),
  fox: () => {
    const f = pw('renard');
    return f && !f.lost;
  },
  judge: () => pw('juge') && !S.judgeUsed,
  wolves: () => alive().some(isWolf) && nonWolves().length > 0,
  infect: () => holder('infect') && !S.infectUsed && S.acts.wolfFinal,
  gml: () => holder('gml') && !S.wolfDied,
  white: () => holder('loupblanc') && whiteNight() && alive().some((p) => isWolf(p) && p.role !== 'loupblanc'),
  witch: () => pw('sorciere') && (S.witch.heal || S.witch.poison),
  raven: () => pw('corbeau'),
  flute: () => holder('flutiste') && alive().some((p) => !p.charmed && p.role !== 'flutiste'),
  charmed: () => S.acts.charm.length > 0,
  dawn: () => true,
};
export function skipSteps() {
  while (S.step < NSTEPS.length - 1 && !NCOND[NSTEPS[S.step]]()) S.step++;
}

/* Mode téléphone tournant : action de chaque joueur */
const P1KINDS = ['voleur', 'cupid', 'enfant', 'chien', 'guard', 'seer', 'fox', 'judge'];
export function roleKind(p) {
  const r = p.role,
    n = S.night;
  if (r === 'voleur' && n === 1 && !S.voleurDone) return 'voleur';
  if (r === 'cupidon' && n === 1 && !S.lovers) return 'cupid';
  if (r === 'enfant' && n === 1 && !p.model) return 'enfant';
  if (r === 'chienloup' && n === 1 && !p.camp) return 'chien';
  if (isWolf(p))
    return nonWolves().length || (r === 'loupblanc' && whiteNight() && alive().some((q) => isWolf(q) && q.id !== p.id))
      ? 'wolf'
      : null;
  if (!hasPower(p)) return null;
  if (r === 'salvateur') return 'guard';
  if (r === 'voyante') return 'seer';
  if (r === 'renard' && !p.lost) return 'fox';
  if (r === 'juge' && !S.judgeUsed) return 'judge';
  if (r === 'sorciere' && (S.witch.heal || S.witch.poison)) return 'witch';
  if (r === 'corbeau') return 'raven';
  if (r === 'petitefille') return 'spy';
  if (r === 'flutiste' && alive().some((q) => !q.charmed && q.id !== p.id)) return 'flute';
  return null;
}
/** Action du joueur pour ce passage ('dummy' = il tient juste le téléphone). */
export function actKind(p, pass) {
  const k = roleKind(p);
  if (!k) return 'dummy';
  if ((S.acts.done[p.id] || []).includes(k)) return 'dummy';
  if (pass === 1 && !P1KINDS.includes(k)) return 'dummy';
  return k;
}
/** Ordre aléatoire du passage ; la Sorcière passe après les loups et la Petite Fille. */
export function buildPass() {
  const pass = S.passes[S.pi];
  let o = shuffle(alive().map((p) => p.id));
  if (pass !== 1) {
    const wid = o.find((id) => P(id).role === 'sorciere');
    if (wid) {
      const wi = o.indexOf(wid);
      let last = -1;
      o.forEach((id, k) => {
        if (isWolf(P(id)) || P(id).role === 'petitefille') last = k;
      });
      if (last > wi) {
        o.splice(wi, 1);
        o.splice(last, 0, wid);
      }
    }
  }
  S.turns = o.map((pid) => ({ pid, pass }));
  S.ti = 0;
  S.tstage = 'cover';
}
/** Prépare l’état d’une nouvelle nuit (sans changer d’écran). */
export function beginNight() {
  S.night++;
  S.acts = newActs();
  S.sel = [];
  S.sel2 = [];
  S.sub = null;
  S.heal = false;
  S.flag = false;
  S.secondVote = false;
  if (S.mode === 'narr') {
    S.step = 0;
    skipSteps();
  } else {
    // première nuit avec rôles d’installation : deux tours de table
    const setup = S.night === 1 && alive().some((p) => ['voleur', 'cupidon', 'enfant', 'chienloup'].includes(p.role));
    S.passes = setup ? [1, 2] : [0];
    S.pi = 0;
    S.np = 'intro';
    buildPass();
  }
}

/* Effets des rôles, communs aux deux modes */
export function doSteal(p, v) {
  if (v !== 'keep') {
    const i = +v,
      r = S.extra[i];
    S.extra[i] = 'voleur';
    p.role = r;
    S.log.push(`Nuit 1 : le Voleur ${p.name} devient ${ROLES[r].name}.`);
  } else S.log.push(`Nuit 1 : le Voleur ${p.name} garde sa carte.`);
  S.voleurDone = true;
}
export function setLovers(ids) {
  S.lovers = ids.slice();
  S.log.push(`Nuit 1 : Cupidon unit ${nm(ids[0])} et ${nm(ids[1])}.`);
}
export function doSeer(id) {
  S.acts.seer = id;
  S.log.push(`Nuit ${S.night} : la Voyante sonde ${nm(id)} (${roleLabel(P(id))}).`);
}
export function doFox(fox, ids) {
  const yes = ids.some((id) => isWolf(P(id)));
  if (!yes) fox.lost = true;
  S.log.push(
    `Nuit ${S.night} : le Renard flaire ${ids.map(nm).join(', ')} : ${yes ? 'un loup' : 'aucun loup, il perd son flair'}.`,
  );
  return yes;
}
export function doJudge(on) {
  if (on) {
    S.judgeNext = true;
    S.judgeUsed = true;
    S.log.push(`Nuit ${S.night} : le Juge bègue demande deux votes.`);
  }
}
export function doChien(p, c) {
  p.camp = c;
  S.log.push(`Nuit 1 : le Chien-Loup ${p.name} choisit ${c === 'loups' ? 'les loups' : 'le village'}.`);
}
export function doEnfant(p, id) {
  p.model = id;
  S.log.push(`Nuit 1 : l’Enfant sauvage ${p.name} choisit ${nm(id)} comme modèle.`);
}
export function doWitch() {
  S.acts.heal = !!S.heal && !!nightVictim();
  S.acts.poison = S.witch.poison && S.sel[0] ? S.sel[0] : null;
  if (S.acts.poison) S.log.push(`Nuit ${S.night} : la Sorcière empoisonne ${nm(S.acts.poison)}.`);
}
export function doCharm(ids) {
  ids.forEach((id) => (P(id).charmed = true));
  S.acts.charm = ids;
  S.log.push(`Nuit ${S.night} : le joueur de flûte charme ${ids.map(nm).join(' et ')}.`);
}

/* ---------- Morts ---------- */
const CAUSE = {
  loups: ', dévoré par les loups',
  poison: ', empoisonné par la Sorcière',
  vote: ', éliminé par le village',
  chasseur: ', abattu par le Chasseur',
  chagrin: ' de chagrin',
  blanc: ', dévoré par le Loup Blanc',
  rouille: ', tué par l’épée rouillée',
  bouc: ', sacrifié comme bouc émissaire',
};
/**
 * Tue les joueurs de `list` ({id,cause,hidden}) et enchaîne les conséquences :
 * amoureux, Enfant sauvage, Chasseur et capitaine (ajoutés à S.pend).
 * Renvoie la liste des morts effectives.
 */
export function kill(list) {
  const out = [],
    q = list.map((x) => Object.assign({}, x));
  while (q.length) {
    const { id, cause, hidden } = q.shift();
    const p = P(id);
    if (!p || !p.alive) continue;
    p.alive = false;
    out.push({ id, cause, hidden });
    S.log.push(
      `${S.screen === 'night' || S.screen === 'morning' ? 'Nuit ' + S.night : 'Jour ' + S.day} : ${p.name} (${roleLabel(p)}) meurt${CAUSE[cause] || ''}.`,
    );
    if (isWolf(p)) S.wolfDied = true;
    if (p.role === 'ange' && !S.angelOver && S.night <= 1 && S.day <= 1 && !S.secondVote) S.angelWon = true;
    if (S.lovers && S.lovers.includes(id)) {
      const o = S.lovers.find((x) => x !== id);
      if (P(o).alive) q.push({ id: o, cause: 'chagrin' });
    }
    S.players.forEach((e) => {
      if (e.alive && e.role === 'enfant' && e.model === id && !e.wild) {
        e.wild = true;
        S.log.push(`${e.name}, l’Enfant sauvage, perd son modèle et devient loup.`);
      }
    });
    if (p.role === 'chasseur' && hasPower(p)) S.pend.push({ type: 'hunter', id });
    if (S.captain === id) S.pend.push({ type: 'captain', id });
  }
  return out;
}

/** Camp gagnant, ou null si la partie continue. */
export function winner() {
  if (S.angelWon) return 'ange';
  const al = alive();
  if (!al.length) return 'personne';
  if (S.lovers) {
    const [a, b] = S.lovers.map(P);
    if (a.alive && b.alive && al.length === 2 && campOf(a) !== campOf(b)) return 'amoureux';
  }
  const fl = holder('flutiste');
  if (fl && al.every((p) => p.id === fl.id || p.charmed)) return 'flutiste';
  const se = holder('sectaire');
  if (se && al.every((p) => p.group === se.group)) return 'sectaire';
  const wolves = al.filter(isWolf),
    white = wolves.find((p) => p.role === 'loupblanc');
  if (al.length === 1 && white) return 'loupblanc';
  if (!wolves.length) return 'village';
  if (white) return null;
  if (wolves.length >= al.length - wolves.length) return 'loups';
  return null;
}

/** Résout la nuit : protections, potions, morts, épée rouillée, ours. Remplit S.announce. */
export function resolveDawn() {
  const a = S.acts;
  let target = resolveWolves();
  const deaths = [];
  if (a.spyCaught) {
    const pf = alive().find((p) => p.role === 'petitefille');
    if (pf) {
      target = pf.id;
      S.log.push(`Nuit ${S.night} : la Petite Fille ${pf.name} est surprise par la meute.`);
    }
  }
  const strike = (id, cause) => {
    const p = P(id);
    if (!p || !p.alive) return;
    if (a.guard === id) {
      S.log.push(`Nuit ${S.night} : le Salvateur protège ${p.name}.`);
      return;
    }
    if (p.role === 'ancien' && p.ancienLife > 0) {
      p.ancienLife = 0;
      S.log.push(`Nuit ${S.night} : l’Ancien ${p.name} résiste à l’attaque.`);
      return;
    }
    deaths.push({ id, cause });
  };
  // chevalier de la nuit précédente
  if (S.rust) {
    const w = P(S.rust);
    if (w && w.alive) deaths.push({ id: w.id, cause: 'rouille' });
    S.rust = null;
  }
  if (target) {
    const p = P(target);
    if (a.guard === target) S.log.push(`Nuit ${S.night} : le Salvateur protège ${p.name}.`);
    else if (a.heal) S.log.push(`Nuit ${S.night} : la Sorcière sauve ${p.name}.`);
    else if (a.infect && !S.infectUsed && !a.spyCaught) {
      p.infected = true;
      S.infectUsed = true;
      S.log.push(`Nuit ${S.night} : ${p.name} est infecté et rejoint la meute.`);
    } else if (p.role === 'ancien' && p.ancienLife > 0) {
      p.ancienLife = 0;
      S.log.push(`Nuit ${S.night} : l’Ancien ${p.name} résiste à l’attaque.`);
    } else deaths.push({ id: target, cause: 'loups' });
  }
  if (a.gml && a.gml !== target) strike(a.gml, 'loups');
  if (a.white && !deaths.some((d) => d.id === a.white)) deaths.push({ id: a.white, cause: 'blanc' });
  if (a.poison && !deaths.some((d) => d.id === a.poison)) deaths.push({ id: a.poison, cause: 'poison' });
  if (a.heal) S.witch.heal = false;
  if (a.poison) S.witch.poison = false;
  S.guardLast = a.guard || null;
  S.raven = a.raven || null;
  S.day = S.night;
  S.screen = 'morning';
  const uniq = [];
  deaths.forEach((d) => {
    if (!uniq.some((u) => u.id === d.id)) uniq.push(d);
  });
  const dead = kill(uniq);
  // Chevalier dévoré : le premier loup à sa gauche mourra la nuit suivante
  const kn = dead
    .map((d) => P(d.id))
    .find((p) => p.role === 'chevalier' && hasPower(p) && deaths.some((d) => d.id === p.id && d.cause === 'loups'));
  if (kn) {
    const n = S.players.length;
    for (let i = 1; i < n; i++) {
      const q = S.players[(kn.seat + i) % n];
      if (q.alive && isWolf(q)) {
        S.rust = q.id;
        S.log.push(`Nuit ${S.night} : l’épée rouillée de ${kn.name} infecte ${q.name}.`);
        break;
      }
    }
  }
  const bear = pw('ours');
  let growl = null;
  if (bear) {
    const l = nextAlive(bear, 1),
      r = nextAlive(bear, -1);
    growl = [l, r].some((q) => q && isWolf(q));
  }
  S.announce = { dead, growl, bearName: bear ? bear.name : null, raven: S.raven && P(S.raven).alive ? S.raven : null };
  S.after = 'day';
}

/* ---------- Jour ---------- */
/** Décompte du vote secret (capitaine x2, marque du corbeau +2). */
export function tally(ballots) {
  const t = {};
  Object.entries(ballots).forEach(([voter, x]) => {
    t[x] = (t[x] || 0) + (voter === S.captain ? 2 : 1);
  });
  if (S.raven && P(S.raven).alive) t[S.raven] = (t[S.raven] || 0) + 2;
  const rows = Object.entries(t).sort((a, b) => b[1] - a[1]);
  const max = rows.length ? rows[0][1] : 0;
  const top = rows.filter((r) => r[1] === max).map((r) => r[0]);
  const total = rows.reduce((s, r) => s + r[1], 0) || 1;
  return { rows, top, total, tie: top.length > 1 };
}
/** La Servante peut-elle se dévouer pour l’éliminé `id` ? */
export function servanteCanSwap(id) {
  const sv = holder('servante');
  return !!(
    sv &&
    hasPower(sv) &&
    !S.servanteUsed &&
    sv.id !== id &&
    !(S.lovers && S.lovers.includes(sv.id)) &&
    !(P(id).role === 'idiot' && !P(id).idiotRevealed && !S.powersLost)
  );
}
/** Élimination par le village (Idiot épargné, Ancien, Servante). Remplit S.announce. */
export function eliminate(id, servante) {
  const p = P(id);
  S.announce = { dead: [] };
  if (p.role === 'idiot' && !p.idiotRevealed && !S.powersLost) {
    p.idiotRevealed = true;
    S.announce.idiot = id;
    S.log.push(`Jour ${S.day} : le village vote contre ${p.name}, l’Idiot du village. Il est épargné.`);
    return;
  }
  if (p.role === 'ancien' && !servante) {
    S.powersLost = true;
  }
  const oldRole = p.role;
  const dead = kill([{ id, cause: 'vote', hidden: servante }]);
  if (p.role === 'ancien' && !servante) S.pend = S.pend.filter((e) => e.type !== 'hunter');
  if (servante) {
    const sv = P(S.servedBy);
    sv.role = oldRole;
    sv.ancienLife = 1;
    sv.idiotRevealed = false;
    sv.lost = false;
    if (oldRole === 'enfant') {
      sv.model = p.model;
      sv.wild = p.wild;
    }
    if (oldRole === 'chienloup') sv.camp = p.camp;
    if (p.infected) sv.infected = true;
    p.hiddenRole = true;
    S.announce.servante = sv.id;
    S.pend = S.pend.filter((e) => !(e.type === 'hunter' && e.id === id));
    S.log.push(`Jour ${S.day} : la Servante ${sv.name} prend le rôle de ${p.name} (${ROLES[oldRole].name}).`);
  }
  S.announce.dead = dead;
}
