// Fragments HTML réutilisés par les écrans.
import { S } from '../state.js';
import { P, alive, R, campOf, roleLabel, art } from '../rules.js';
import { esc } from '../util.js';
import { narration } from '../speech.js';

export { esc };

const hue = (s) => {
  let h = 0;
  for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
};
const initials = (s) =>
  String(s)
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || '?';
/** Avatar : photo ou initiales sur une teinte dérivée du nom. */
export function av(p, size) {
  size = size || '';
  if (p && p.photo) return `<img class="av ${size}" src="${p.photo}" alt="">`;
  const n = p ? p.name : '?';
  return `<span class="av ${size}" style="--h:${hue(n)}" aria-hidden="true">${esc(initials(n))}</span>`;
}
export const campLabel = { loups: 'Camp des loups', village: 'Camp du village', solo: 'Joue seul' };

/** Informations publiques sous le nom d’un joueur. */
function publicTag(p) {
  const t = [];
  if (S.captain === p.id) t.push('Capitaine');
  if (p.role === 'villvill') t.push('Villageois-Villageois');
  if (p.idiotRevealed) t.push('Idiot · ne vote plus');
  if (p.group) t.push('Clan ' + p.group);
  return t.length ? `<span class="rl">${t.join(' · ')}</span>` : '';
}
/**
 * Grille de joueurs. Options : sel (ids sélectionnés), dis (désactivé ?), act (action data-a),
 * static (non cliquable), role (afficher le rôle), pub (infos publiques), extra (HTML en plus).
 */
export function grid(list, o) {
  o = o || {};
  const sel = o.sel || S.sel;
  const dis = o.dis || (() => false);
  const act = o.act || 'pick';
  if (!list.length) return `<p class="muted small">Aucun joueur à désigner.</p>`;
  return `<div class="grid">${list
    .map((p) => {
      const d = o.static ? '' : dis(p) ? 'disabled' : '';
      return `<button class="pl ${sel.includes(p.id) ? 'sel' : ''} ${p.alive ? '' : 'dead'} ${o.static ? 'static' : ''}" ${o.static ? 'tabindex="-1"' : `data-a="${act}" data-v="${p.id}"`} ${d}>${av(p)}<span class="nm">${esc(p.name)}</span>${o.role ? `<span class="rl">${roleLabel(p)}</span>` : ''}${o.pub ? publicTag(p) : ''}${o.extra ? o.extra(p) : ''}</button>`;
    })
    .join('')}</div>`;
}
export const faces = (list) =>
  `<div class="grid">${list.map((m) => `<div class="pl static">${av(m)}<span class="nm">${esc(m.name)}</span></div>`).join('')}</div>`;
/** Bloc « Le narrateur dit » ; mémorise le texte pour la lecture à voix haute. */
export function script(text, hint) {
  narration.current = text;
  return `<div class="script"><div class="row"><span class="eyebrow">Le narrateur dit</span><button class="mini" data-a="say">Lire à voix haute</button></div><p class="say">${esc(text)}</p>${hint ? `<p class="hint">${hint}</p>` : ''}</div>`;
}

/* Cartes de rôle */
export function roleCard(p, lead) {
  const r = R(p),
    c = campOf(p);
  let extra = '';
  if (p.group)
    extra += `<p><b>Clan ${p.group}.</b> <span class="muted">Ton clan est public : il s’affiche pour tout le monde.</span></p>`;
  return `<div class="card ${c}"><div class="glyph">${r.name[0]}</div><div class="who">${av(p, 'lg')}<div><div class="eyebrow">${lead || esc(p.name) + ', tu es'}</div><h2 class="rname">${r.name}</h2><span class="camp ${c}">${campLabel[c]}</span></div></div><p>${r.desc}</p>${r.tip ? `<p class="tip">${r.tip}</p>` : ''}${extra}</div>`;
}
export function smallCard(t, lead) {
  const c = campOf(t);
  return `<div class="card ${c}"><div class="who">${av(t, 'lg')}<div><div class="eyebrow">${lead || esc(t.name) + ' est'}</div><h2 class="rname">${roleLabel(t)}</h2><span class="camp ${c}">${campLabel[c]}</span></div></div></div>`;
}
/** Infos secrètes montrées au joueur qui tient le téléphone (amoureux, famille, charme…). */
export function infoBoxes(p) {
  let h = '';
  if (S.lovers && S.lovers.includes(p.id)) {
    const o = P(S.lovers.find((x) => x !== p.id));
    h += `<div class="lover">${av(o, 'sm')}<p>Cupidon t’a frappé : tu es <b>amoureux de ${esc(o.name)}</b>${o.alive ? '' : ' (mort)'}. Si l’un de vous meurt, l’autre meurt aussi.${campOf(o) !== campOf(p) ? ' Vous n’êtes pas du même camp : vous gagnez si vous êtes les deux derniers.' : ''}</p></div>`;
  }
  if (p.role === 'soeurs' || p.role === 'freres') {
    const fam = S.players.filter((q) => q.role === p.role && q.id !== p.id);
    h += `<div class="panel"><span class="eyebrow">${p.role === 'soeurs' ? 'Ta sœur' : 'Tes frères'}</span>${faces(fam)}</div>`;
  }
  if (p.charmed) {
    const ch = alive().filter((q) => q.charmed && q.id !== p.id);
    h += `<div class="panel"><b>Tu es charmé par le joueur de flûte.</b><span class="small muted">${ch.length ? 'Autres charmés : ' + ch.map((q) => esc(q.name)).join(', ') + '.' : ''} Tu restes dans ton camp.</span></div>`;
  }
  if (p.infected)
    h += `<div class="panel"><b style="color:var(--wolf)">Tu as été infecté.</b><span class="small muted">Tu fais désormais partie de la meute, en secret.</span></div>`;
  if (p.role === 'enfant' && p.model) {
    const m = P(p.model);
    h += `<div class="panel"><span class="small">${p.wild ? `<b style="color:var(--wolf)">Ton modèle ${esc(m.name)} est mort : tu es devenu loup-garou.</b>` : `Ton modèle : <b>${esc(m.name)}</b>. S’il meurt, tu deviens loup.`}</span></div>`;
  }
  return h;
}

/* Annonces de mort */
export function deathList(dead) {
  return dead
    .map((d) => {
      const p = P(d.id);
      return `<div class="death">${av(p, 'lg')}<div><b>${esc(p.name)}</b><br><span class="muted">${d.cause === 'chagrin' ? 'meurt de chagrin. ' : d.cause === 'rouille' ? 'succombe à l’épée rouillée. ' : ''}${d.hidden ? 'Son rôle reste secret.' : 'C’était'}</span> ${d.hidden ? '' : `<span class="camp ${campOf(p)}">${roleLabel(p)}</span>`}</div></div>`;
    })
    .join('');
}
export function deathSpeech(dead) {
  return dead
    .map((d) => {
      const p = P(d.id);
      const how = d.cause === 'chagrin' ? ', fou de chagrin, rejoint son amour' : ' est mort';
      return d.hidden ? `${p.name}${how}. Son rôle reste secret.` : `${p.name}${how}. C’était ${art(p)}${R(p).name}.`;
    })
    .join(' ');
}

/* Barre du haut */
/** L’écran peut-il être vu par tous (et donc proposer le grimoire) ? */
export function isPublic() {
  if (!S.players.length) return false;
  const s = S.screen;
  if (['dealt', 'morning', 'day', 'mayor', 'verdict', 'servante', 'pend', 'end'].includes(s)) return true;
  if (s === 'night') return S.mode === 'narr' ? !(S.info && S.info.stage !== 'end') : S.np !== 'turns';
  if (s === 'vote') return !S.vote || S.vote.method !== 'secret' || S.vote.stage === 'tally';
  return false;
}
export function header() {
  const ph =
    {
      night: 'Nuit ' + S.night,
      morning: 'Aube ' + S.day,
      day: 'Jour ' + S.day,
      mayor: 'Jour ' + S.day,
      vote: (S.secondVote ? '2e vote' : 'Vote') + ' · jour ' + S.day,
      verdict: 'Jour ' + S.day,
      servante: 'Jour ' + S.day,
      pend: 'Dernier souffle',
      dealt: 'Avant la nuit',
      deal: 'Distribution',
      end: 'Fin',
    }[S.screen] || '';
  return `<div class="top"><span class="mark">Loup-Garou de poche</span>${ph ? `<span class="chip">${ph}</span>` : ''}${isPublic() ? `<button class="mini" data-a="grim">Grimoire</button>` : ''}</div>`;
}
