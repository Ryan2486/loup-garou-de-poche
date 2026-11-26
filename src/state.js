// État unique de la partie + persistance localStorage (aucun serveur).
import { suggest } from './roles.js';

export const SAVE_KEY = 'loupgarou-poche-v2';

/** Nouvel état vierge. */
export function fresh() {
  return {
    screen: 'home',
    mode: 'pass',
    tts: false,
    captainOpt: true,
    captainPick: 'choix',
    info: null,
    n: 8,
    comp: suggest(8),
    roster: [],
    players: [],
    deal: null,
    dealRoles: [],
    extra: [],
    night: 0,
    day: 0,
    witch: { heal: true, poison: true },
    guardLast: null,
    powersLost: false,
    lovers: null,
    captain: null,
    captainDone: false,
    infectUsed: false,
    judgeUsed: false,
    judgeNext: false,
    secondVote: false,
    wolfDied: false,
    rust: null,
    raven: null,
    angelWon: false,
    angelOver: false,
    servanteUsed: false,
    voleurDone: false,
    acts: null,
    steps: [],
    step: 0,
    passes: [],
    pi: 0,
    turns: [],
    ti: 0,
    tstage: 'cover',
    np: 'intro',
    sel: [],
    sel2: [],
    sub: null,
    heal: false,
    flag: false,
    log: [],
    announce: null,
    pend: [],
    after: null,
    vote: null,
    winner: null,
    grim: 0,
    timer: { len: 180, left: 180, endAt: null },
  };
}

/** L’état courant. Toujours le même objet : on le modifie, on ne le réassigne jamais. */
export const S = fresh();

/** Remplace tout le contenu de S (en place) par `next`. */
export function resetState(next) {
  if (next === S) return;
  Object.keys(S).forEach((k) => delete S[k]);
  Object.assign(S, next);
}

/** Remet S à zéro en gardant les champs de `keep`. */
export function newState(keep) {
  resetState(Object.assign(fresh(), keep));
}

// Partie interrompue retrouvée au chargement (proposée sur l’accueil)
let saved = null;
export const getSaved = () => saved;
export const clearSaved = () => {
  saved = null;
};

/** Lit la sauvegarde : récupère le roster et une éventuelle partie en cours. */
export function loadSaved() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && s.roster) S.roster = s.roster;
      if (s && s.players && s.players.length && !['end', 'home', 'setup', 'rules'].includes(s.screen)) saved = s;
    }
  } catch (e) {
    /* stockage indisponible */
  }
}

/** Sauvegarde S ; si le quota est dépassé, réessaie sans les photos. */
export function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(S));
  } catch (e) {
    try {
      localStorage.setItem(
        SAVE_KEY,
        JSON.stringify(
          Object.assign({}, S, { roster: [], players: S.players.map((p) => Object.assign({}, p, { photo: null })) }),
        ),
      );
    } catch (_) {
      /* tant pis */
    }
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch (e) {
    /* ignore */
  }
}
