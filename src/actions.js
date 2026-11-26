// Actions déclenchées par les boutons [data-a] (A[nom](data-v)) et enchaînement des phases.
import { SPECIALS, WOLFCARDS, suggest, cardCount, deckSize } from './roles.js';
import { S, newState, resetState, getSaved, clearSaved, clearSave } from './state.js';
import {
  P,
  alive,
  holder,
  isWolf,
  nm,
  winner,
  kill,
  resolveDawn,
  beginNight,
  skipSteps,
  buildPass,
  NSTEPS,
  actKind,
  doSteal,
  setLovers,
  doSeer,
  doFox,
  doJudge,
  doChien,
  doEnfant,
  doWitch,
  doCharm,
  servanteCanSwap,
  eliminate,
} from './rules.js';
import { shuffle, pickRand } from './util.js';
import { narration, speak, vibrate } from './speech.js';
import { timeLeft, fmt } from './timer.js';
import { render, go, top } from './ui/render.js';

/* ---------- Enchaînement des phases ---------- */
export function startNight() {
  beginNight();
  go('night');
}
export function dawn() {
  resolveDawn();
  go('morning');
}
/** Après une annonce : dernier souffle, fin de partie, ou phase suivante. */
export function proceed() {
  if (S.pend.length) {
    S.sel = [];
    S.sub = null;
    go('pend');
    return;
  }
  const w = winner();
  if (w) {
    S.winner = w;
    go('end');
    return;
  }
  if (S.after === 'day') {
    S.timer.left = S.timer.len;
    S.timer.endAt = null;
    if (S.captainOpt && !S.captainDone) {
      S.sub = null;
      go('mayor');
      return;
    }
    go('day');
  } else if (S.after === 'vote2') {
    S.after = 'night';
    S.secondVote = true;
    S.vote = { stage: 'intro' };
    go('vote');
  } else {
    if (S.day === 1 && !S.angelOver) {
      S.angelOver = true;
      const a = holder('ange');
      if (a) S.log.push(`L’Ange ${a.name} a survécu au premier tour : il devient simple villageois.`);
    }
    startNight();
  }
}
function doElim(id, servante) {
  eliminate(id, servante);
  go('verdict');
}

let tick = null;
/** Fait tourner l’affichage du chrono ; à zéro, vibre et annonce le vote. */
export function runTick() {
  clearInterval(tick);
  tick = setInterval(() => {
    if (S.screen !== 'day' || !S.timer.endAt) {
      clearInterval(tick);
      return;
    }
    const l = timeLeft(),
      el = document.getElementById('timer');
    if (el) el.textContent = fmt(Math.ceil(l));
    if (l <= 0) {
      S.timer.endAt = null;
      S.timer.left = 0;
      clearInterval(tick);
      vibrate([200, 100, 200]);
      if (S.tts) speak('Le temps est écoulé. Place au vote.');
      render();
    }
  }, 250);
}

/** Nombre de joueurs sélectionnables pour l’action en cours. */
function pickMax() {
  if (S.screen !== 'night') return 1;
  const k =
    S.mode === 'narr'
      ? NSTEPS[S.step]
      : (() => {
          const t = S.turns[S.ti];
          return t ? actKind(P(t.pid), t.pass) : '';
        })();
  return { cupid: 2, fox: 3, flute: 2 }[k] || 1;
}
/** Réglages conservés d’une partie à l’autre. */
const keepSettings = () => ({
  mode: S.mode,
  tts: S.tts,
  captainOpt: S.captainOpt,
  captainPick: S.captainPick || 'choix',
  roster: S.roster,
});

export const A = {};

/* ---------- Accueil et préparation ---------- */
A.go = (v) => go(v);
A.new = () => {
  const k = keepSettings();
  k.n = Math.max(4, S.roster.length || S.n);
  clearSaved();
  newState(k);
  S.comp = suggest(S.n);
  go('setup');
};
A.resume = () => {
  const r = S.roster;
  resetState(getSaved());
  S.roster = S.roster || r;
  clearSaved();
  S.grim = 0;
  render();
  if (S.screen === 'day' && S.timer.endAt) runTick();
};
A.n = (v) => {
  S.n = Math.min(24, Math.max(4, S.n + +v));
  S.comp = suggest(S.n);
  render();
};
A.mode = (v) => {
  S.mode = v;
  render();
};
A.tts = () => {
  S.tts = !S.tts;
  if (S.tts) speak('La voix du narrateur est activée.');
  render();
};
A.capOpt = () => {
  S.captainOpt = !S.captainOpt;
  render();
};
A.capPick = (v) => {
  S.captainPick = v;
  render();
};
A.suggest = () => {
  S.comp = suggest(S.n);
  render();
};
A.clearRoles = () => {
  S.comp = { loup: S.comp.loup || 1 };
  render();
};
A.wolf = (v) => {
  S.comp.loup = Math.max(0, Math.min(S.n - 1, (S.comp.loup || 0) + +v));
  render();
};
A.tog = (r) => {
  S.comp[r] = S.comp[r] ? 0 : 1;
  render();
};

/* ---------- Distribution ---------- */
A.startDeal = () => {
  const c = S.comp,
    deck = [];
  ['loup', ...SPECIALS].forEach((r) => {
    for (let i = 0; i < cardCount(c, r); i++) deck.push(r);
  });
  while (deck.length < deckSize(c, S.n)) deck.push('villageois');
  const k = keepSettings();
  k.n = S.n;
  k.comp = c;
  newState(k);
  let cards = shuffle(deck),
    extra = [];
  // Voleur : deux cartes hors jeu, en gardant au moins un loup en jeu
  if (c.voleur) {
    let rest = cards.filter((r, i) => i !== cards.indexOf('voleur'));
    do rest = shuffle(rest);
    while (!rest.slice(2).some((r) => WOLFCARDS.includes(r)));
    extra = rest.slice(0, 2);
    cards = shuffle(['voleur', ...rest.slice(2)]);
  }
  S.dealRoles = cards;
  S.extra = extra;
  // Sectaire : clans Soleil / Lune répartis au hasard
  if (c.sectaire) {
    const g = shuffle(cards.map((_, i) => i));
    S.groups = [];
    g.forEach((idx, j) => (S.groups[idx] = j % 2 ? 'Lune' : 'Soleil'));
  }
  S.deal = {
    i: 0,
    stage: 'cover',
    name: (S.roster[0] && S.roster[0].name) || '',
    photo: (S.roster[0] && S.roster[0].photo) || null,
  };
  go('deal');
};
A.dealGo = () => {
  S.deal.stage = 'id';
  render();
};
A.reveal = () => {
  const d = S.deal,
    name = d.name.trim();
  if (!name) return;
  S.players[d.i] = {
    id: 'p' + d.i,
    seat: d.i,
    name,
    photo: d.photo,
    role: S.dealRoles[d.i],
    alive: true,
    ancienLife: 1,
    group: S.groups ? S.groups[d.i] : null,
  };
  S.roster[d.i] = { name, photo: d.photo };
  d.stage = 'role';
  vibrate(40);
  render();
};
A.hideRole = () => {
  const d = S.deal;
  d.i++;
  if (d.i >= S.n) {
    S.roster = S.roster.slice(0, S.n);
    go('dealt');
    return;
  }
  const r = S.roster[d.i];
  d.stage = 'cover';
  d.name = (r && r.name) || '';
  d.photo = (r && r.photo) || null;
  render();
  top();
};
A.startNight = () => startNight();

/* ---------- Sélection ---------- */
A.pick = (id) => {
  const max = pickMax(),
    i = S.sel.indexOf(id);
  if (i >= 0) S.sel.splice(i, 1);
  else if (max === 1) S.sel = [id];
  else {
    S.sel.push(id);
    if (S.sel.length > max) S.sel.shift();
  }
  render();
};
A.pick2 = (id) => {
  S.sel2 = S.sel2[0] === id ? [] : [id];
  render();
};
A.say = () => speak(narration.current);
A.flag = () => {
  S.flag = !S.flag;
  render();
};
A.heal = () => {
  S.heal = !S.heal;
  render();
};

/* ---------- Nuit, mode narrateur ---------- */
/* Reconnaissance (amoureux, sœurs/frères, charmés) : tapoter ou faire tourner le téléphone. */
A.infoTap = () => {
  S.sub = 'tap';
  render();
};
A.infoPass = () => {
  S.info = { kind: NSTEPS[S.step], order: shuffle(alive().map((p) => p.id)), i: 0, stage: 'cover' };
  render();
  top();
};
A.infoGo = () => {
  S.info.stage = 'show';
  render();
  top();
};
A.infoHide = () => {
  S.info.i++;
  S.info.stage = S.info.i >= S.info.order.length ? 'end' : 'cover';
  render();
  top();
};
A.next = () => {
  S.step++;
  S.info = null;
  S.sel = [];
  S.sel2 = [];
  S.sub = null;
  S.heal = false;
  skipSteps();
  render();
  top();
};
A.steal = (v) => {
  const p = S.mode === 'narr' ? holder('voleur') : P(S.turns[S.ti].pid);
  doSteal(p, v);
  S.sub = S.mode === 'narr' ? p.id : 'stolen';
  render();
};
A.cupidOk = () => {
  setLovers(S.sel);
  A.next();
};
A.enfantOk = () => {
  doEnfant(holder('enfant'), S.sel[0]);
  A.next();
};
A.chien = (v) => {
  if (S.mode === 'narr') {
    doChien(holder('chienloup'), v);
    A.next();
  } else {
    doChien(P(S.turns[S.ti].pid), v);
    A.turnDone();
  }
};
A.guardOk = () => {
  S.acts.guard = S.sel[0];
  A.next();
};
A.seerOk = () => {
  doSeer(S.sel[0]);
  S.sub = S.sel[0];
  render();
};
A.foxOk = () => {
  S.sub = doFox(holder('renard'), S.sel);
  render();
};
A.judge = (v) => {
  doJudge(v === '1');
  A.next();
};
A.wolfOk = () => {
  S.acts.wolfFinal = S.sel[0];
  S.acts.wolfResolved = true;
  S.log.push(`Nuit ${S.night} : la meute attaque ${nm(S.sel[0])}.`);
  A.next();
};
A.infect = (v) => {
  S.acts.infect = v === '1';
  A.next();
};
A.gmlOk = () => {
  S.acts.gml = S.sel[0];
  A.next();
};
A.whiteOk = () => {
  S.acts.white = S.sel[0];
  A.next();
};
A.witchOk = () => {
  doWitch();
  A.next();
};
A.ravenOk = () => {
  S.acts.raven = S.sel[0];
  A.next();
};
A.fluteOk = () => {
  doCharm(S.sel.slice());
  A.next();
};
A.dawn = () => dawn();

/* ---------- Nuit, téléphone tournant ---------- */
A.passStart = () => {
  S.np = 'turns';
  render();
};
A.turnGo = () => {
  S.tstage = 'act';
  S.sel = [];
  S.sel2 = [];
  S.sub = null;
  S.heal = false;
  S.flag = false;
  render();
  top();
};
A.spy = (v) => {
  if (v !== '1') {
    A.turnDone();
    return;
  }
  const wolves = alive().filter(isWolf);
  if (Math.random() < 1 / 3) {
    S.acts.spyCaught = true;
    S.sub = 'caught';
  } else S.sub = pickRand(wolves).id;
  render();
};
A.actOk = () => {
  const t = S.turns[S.ti],
    p = P(t.pid),
    k = actKind(p, t.pass);
  switch (k) {
    case 'cupid':
      setLovers(S.sel);
      break;
    case 'enfant':
      doEnfant(p, S.sel[0]);
      break;
    case 'guard':
      S.acts.guard = S.sel[0];
      break;
    case 'seer':
      doSeer(S.sel[0]);
      S.sub = S.sel[0];
      render();
      return;
    case 'fox':
      S.sub = doFox(p, S.sel);
      render();
      return;
    case 'judge':
      doJudge(S.flag);
      break;
    case 'wolf':
      S.acts.wolfVotes[p.id] = S.sel[0];
      S.acts.wolfResolved = false;
      if (p.role === 'infect' && S.flag) S.acts.infect = true;
      if (p.role === 'gml' && S.sel2[0]) S.acts.gml = S.sel2[0];
      if (p.role === 'loupblanc' && S.sel2[0]) S.acts.white = S.sel2[0];
      break;
    case 'witch':
      doWitch();
      break;
    case 'raven':
      S.acts.raven = S.sel[0] || null;
      break;
    case 'flute':
      doCharm(S.sel.slice());
      break;
  }
  A.turnDone();
};
A.turnDone = () => {
  const t = S.turns[S.ti],
    p = P(t.pid);
  const stolen = S.sub === 'stolen',
    k = stolen ? 'voleur' : actKind(p, t.pass);
  if (k !== 'dummy') {
    (S.acts.done[p.id] = S.acts.done[p.id] || []).push(k);
  }
  // le Voleur qui vient de prendre un rôle actif joue ce rôle tout de suite
  if (stolen && actKind(p, t.pass) !== 'dummy') {
    S.sel = [];
    S.sel2 = [];
    S.sub = null;
    S.heal = false;
    S.flag = false;
    render();
    top();
    return;
  }
  S.ti++;
  S.sel = [];
  S.sel2 = [];
  S.sub = null;
  S.heal = false;
  S.flag = false;
  S.tstage = 'cover';
  if (S.ti >= S.turns.length) {
    if (S.pi < S.passes.length - 1) {
      S.pi++;
      buildPass();
    } else S.np = 'end';
  }
  render();
  top();
};

/* ---------- Morts et jour ---------- */
A.proceed = () => proceed();
A.shoot = () => {
  const d = kill([{ id: S.sel[0], cause: 'chasseur' }]);
  S.sub = d;
  render();
};
A.pendDone = () => {
  S.pend.shift();
  S.sub = null;
  S.sel = [];
  proceed();
};
A.succDraw = () => {
  S.sub = pickRand(alive()).id;
  render();
};
A.succ = () => {
  const id = S.sub || S.sel[0];
  if (!id) return;
  S.captain = id;
  S.log.push(`${nm(id)} devient capitaine${S.sub ? ' (tirage au sort)' : ''}.`);
  A.pendDone();
};
A.mayorDraw = () => {
  S.sub = pickRand(alive()).id;
  render();
};
A.mayorOk = () => {
  const id = S.sub || S.sel[0];
  if (!id) return;
  S.captain = id;
  S.captainDone = true;
  S.log.push(`Jour ${S.day} : ${nm(id)} devient capitaine${S.sub ? ' (tirage au sort)' : ''}.`);
  S.sub = null;
  go('day');
};
A.mayorSkip = () => {
  S.captainDone = true;
  go('day');
};
A.tgo = () => {
  const t = S.timer;
  if (t.endAt) {
    t.left = timeLeft();
    t.endAt = null;
  } else {
    if (t.left <= 0) t.left = t.len;
    t.endAt = Date.now() + t.left * 1000;
    runTick();
  }
  render();
};
A.tplus = () => {
  const t = S.timer;
  t.len += 30;
  if (t.endAt) t.endAt += 30000;
  else t.left += 30;
  render();
};
A.tmin = () => {
  const t = S.timer;
  t.len = Math.max(30, t.len - 30);
  if (t.endAt) t.endAt = Math.max(Date.now(), t.endAt - 30000);
  else t.left = Math.max(0, t.left - 30);
  render();
};

/* ---------- Vote ---------- */
A.toVote = () => {
  S.timer.endAt = null;
  if (S.judgeNext) {
    S.judgeNext = false;
    S.after = 'vote2';
  } else S.after = 'night';
  S.secondVote = false;
  S.vote = { stage: 'intro' };
  go('vote');
};
A.voteHand = () => {
  S.vote = { method: 'hand', stage: 'act' };
  render();
};
A.voteSecret = () => {
  const voters = shuffle(
    alive()
      .filter((p) => !p.idiotRevealed)
      .map((p) => p.id),
  );
  S.vote = { method: 'secret', voters, vi: 0, stage: voters.length ? 'cover' : 'tally', ballots: {} };
  render();
};
A.vGo = () => {
  S.vote.stage = 'act';
  S.sel = [];
  render();
  top();
};
A.vOk = () => {
  const v = S.vote;
  v.ballots[v.voters[v.vi]] = S.sel[0];
  v.vi++;
  S.sel = [];
  v.stage = v.vi >= v.voters.length ? 'tally' : 'cover';
  render();
  top();
};
A.elim = (v) => {
  const id = v || S.sel[0];
  if (!id) return;
  if (servanteCanSwap(id)) {
    S.pendingElim = id;
    go('servante');
    return;
  }
  doElim(id, false);
};
A.serv = (v) => {
  const id = S.pendingElim;
  S.pendingElim = null;
  if (v === '1') {
    const sv = holder('servante');
    S.servanteUsed = true;
    S.servedBy = sv.id;
    doElim(id, true);
  } else doElim(id, false);
};
A.tie = () => {
  const b = holder('bouc');
  if (b) {
    S.announce = { dead: kill([{ id: b.id, cause: 'bouc' }]) };
    go('verdict');
  } else A.noElim();
};
A.noElim = () => {
  S.announce = { dead: [] };
  S.log.push(`Jour ${S.day} : personne n’est éliminé.`);
  go('verdict');
};

/* ---------- Fin, grimoire ---------- */
A.replay = () => {
  const k = keepSettings();
  k.n = S.players.length;
  newState(k);
  S.comp = suggest(S.n);
  go('setup');
};
A.grim = () => {
  S.grim = 1;
  render();
};
A.grimOpen = () => {
  S.grim = 2;
  render();
};
A.grimClose = () => {
  S.grim = 0;
  render();
};
A.grimQuit = () => {
  S.grim = 3;
  render();
};
A.quit = () => {
  const k = keepSettings();
  newState(k);
  clearSaved();
  clearSave();
  go('home');
};
