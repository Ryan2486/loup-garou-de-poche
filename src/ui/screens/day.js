// Jour : aube, dernier souffle, capitaine, débat, vote, Servante et verdict.
import { S } from '../../state.js';
import { P, alive, holder, roleLabel, nm, winner, tally } from '../../rules.js';
import { fmt, timeLeft } from '../../timer.js';
import { esc, av, grid, script, deathList, deathSpeech, header } from '../helpers.js';

export const morning = () => {
  const a = S.announce,
    d = a.dead;
  let say = d.length
    ? `Le village se réveille. Cette nuit, ${deathSpeech(d)}`
    : 'Le village se réveille. Personne n’est mort cette nuit.';
  if (a.growl != null) say += a.growl ? ' Grrrr ! L’ours du montreur grogne.' : ' L’ours du montreur reste calme.';
  if (a.raven) say += ` Le corbeau a marqué ${P(a.raven).name} : deux voix contre lui au vote.`;
  return `${header()}<h2>Le jour se lève</h2>${script(say)}<div class="stack">${d.length ? deathList(d) : `<p class="muted">Tous les villageois sont là.</p>`}</div>
${a.growl != null ? `<div class="panel"><b>${a.growl ? 'Grrrr ! L’ours grogne.' : 'L’ours reste calme.'}</b><span class="small muted">${a.growl ? 'Un loup est assis juste à côté de ' + esc(a.bearName) + '.' : 'Aucun loup à côté de ' + esc(a.bearName) + '.'}</span></div>` : ''}
${a.raven ? `<div class="panel"><b>Marque du corbeau sur ${nm(a.raven)}</b><span class="small muted">Il commencera le vote avec deux voix contre lui.</span></div>` : ''}
<button class="btn primary" data-a="proceed">${S.pend.length ? 'Un dernier souffle…' : winner() ? 'Voir le résultat' : 'Commencer le jour'}</button>`;
};
export const pend = () => {
  const e = S.pend[0],
    p = P(e.id);
  if (e.type === 'hunter') {
    if (S.sub)
      return `${header()}<h2>Le coup est parti</h2>${script(`${p.name} a tiré. ${deathSpeech(S.sub)}`)}<div class="stack">${deathList(S.sub)}</div><button class="btn primary" data-a="pendDone">Continuer</button>`;
    if (!alive().length)
      return `${header()}<h2>Le Chasseur</h2><p class="muted">Plus personne à viser.</p><button class="btn primary" data-a="pendDone">Continuer</button>`;
    return `${header()}<h2>Le Chasseur</h2>${script(`${p.name} était le Chasseur. Avant de mourir, il désigne le joueur qu’il emporte avec lui.`)}${grid(alive())}<button class="btn danger" data-a="shoot" ${S.sel.length === 1 ? '' : 'disabled'}>Tirer</button>`;
  }
  const al = alive();
  if (!al.length) {
    return `${header()}<p class="muted">Plus personne pour reprendre le flambeau.</p><button class="btn primary" data-a="pendDone">Continuer</button>`;
  }
  if (S.captainPick === 'hasard') {
    if (S.sub) {
      const n = P(S.sub);
      return `${header()}<h2>Succession</h2>${script(`Le sort désigne ${n.name} comme nouveau capitaine.`)}<div class="cover">${av(n, 'xl')}<h2>${esc(n.name)}</h2></div><button class="btn primary" data-a="succ">Continuer</button>`;
    }
    return `${header()}<h2>Succession</h2>${script(`${p.name} était le capitaine. Son successeur va être tiré au sort.`)}<button class="btn primary" data-a="succDraw">Tirer au sort</button>`;
  }
  return `${header()}<h2>Succession</h2>${script(`${p.name} était le capitaine. Avant de mourir, il désigne son successeur.`)}${grid(al)}<button class="btn primary" data-a="succ" ${S.sel.length === 1 ? '' : 'disabled'}>Nommer capitaine</button>`;
};

/* ================= JOUR ================= */
export const mayor = () => {
  if (S.captainPick === 'hasard') {
    if (S.sub) {
      const p = P(S.sub);
      return `${header()}<h2>Le sort a parlé</h2>${script(`Le sort désigne ${p.name} comme capitaine. Sa voix comptera double.`)}<div class="cover">${av(p, 'xl')}<h2>${esc(p.name)}</h2><span class="eyebrow">Capitaine</span></div><button class="btn primary" data-a="mayorOk">Commencer le débat</button>`;
    }
    return `${header()}<h2>Tirage du capitaine</h2>${script('Avant de débattre, le sort va désigner le capitaine. Sa voix comptera double.')}<button class="btn primary" data-a="mayorDraw">Tirer au sort</button><button class="btn ghost" data-a="mayorSkip">Pas de capitaine</button>`;
  }
  return `${header()}<h2>Choix du capitaine</h2>${script('Avant de débattre, le village a besoin d’un capitaine. Sa voix comptera double.', 'Le narrateur choisit le capitaine : à sa guise, ou après un vote à main levée.')}${grid(alive(), { pub: true })}
<button class="btn primary" data-a="mayorOk" ${S.sel.length === 1 ? '' : 'disabled'}>Nommer ${S.sel.length ? nm(S.sel[0]) : 'ce joueur'} capitaine</button><button class="btn ghost" data-a="mayorSkip">Pas de capitaine</button>`;
};
export const day = () => {
  const al = alive(),
    dead = S.players.filter((p) => !p.alive),
    left = timeLeft();
  return `${header()}<h2>Jour ${S.day}</h2>${script(`Le village débat. Qui sont les loups-garous ? Vous avez ${fmt(S.timer.len).replace(':', ' minutes ')}.`)}
<div class="panel"><div class="timer ${left <= 0 ? 'out' : ''}" id="timer">${fmt(Math.ceil(left))}</div>
<div class="row"><button class="btn" data-a="tmin">−30 s</button><button class="btn primary" data-a="tgo">${S.timer.endAt ? 'Pause' : left <= 0 ? 'Relancer' : 'Lancer'}</button><button class="btn" data-a="tplus">+30 s</button></div></div>
<div class="stack"><span class="eyebrow">En vie · ${al.length}</span>${grid(al, { static: true, pub: true })}</div>
${dead.length ? `<div class="stack"><span class="eyebrow">Morts</span>${grid(dead, { static: true, extra: (p) => `<span class="rl">${S.players.find((x) => x.id === p.id).hiddenRole ? 'rôle secret' : roleLabel(p)}</span>` })}</div>` : ''}
${S.powersLost ? `<p class="hint">L’Ancien a été tué par le village : les villageois n’ont plus de pouvoirs.</p>` : ''}
${S.judgeNext ? `<p class="hint">Le Juge bègue a parlé : il y aura deux votes aujourd’hui.</p>` : ''}
<button class="btn primary" data-a="toVote">Passer au vote</button>`;
};
function voteHints() {
  const h = [];
  if (S.captain && P(S.captain).alive) h.push(`La voix du capitaine ${nm(S.captain)} compte double.`);
  if (S.raven && P(S.raven).alive) h.push(`${nm(S.raven)} commence avec deux voix (corbeau).`);
  const idiots = alive().filter((p) => p.idiotRevealed);
  if (idiots.length) h.push(`${idiots.map((p) => esc(p.name)).join(', ')} ne vote plus.`);
  if (holder('bouc')) h.push('En cas d’égalité, le Bouc émissaire est éliminé.');
  return h.length ? `<p class="hint">${h.join(' ')}</p>` : '';
}
export const vote = () => {
  const v = S.vote;
  if (!v || v.stage === 'intro')
    return `${header()}<h2>${S.secondVote ? 'Second vote' : 'Le vote'}</h2>${script(S.secondVote ? 'Le Juge bègue l’a décidé : un second vote a lieu immédiatement.' : 'Le moment est venu de voter. Qui le village veut-il éliminer ?')}${voteHints()}
<button class="opt" data-a="voteHand"><span class="dot"></span><span><b>À main levée</b><span class="small muted">Chacun pointe un joueur ; le narrateur compte et touche le joueur éliminé.</span></span></button>
<button class="opt" data-a="voteSecret"><span class="dot"></span><span><b>Vote secret</b><span class="small muted">Le téléphone tourne, chacun vote sur l’écran, le résultat s’affiche à la fin.</span></span></button>`;
  if (v.method === 'hand')
    return `${header()}<h2>Vote à main levée</h2>${script('Sur trois, chacun pointe du doigt le joueur qu’il veut éliminer. Un, deux, trois !')}${voteHints()}${grid(alive(), { pub: true })}
<button class="btn danger" data-a="elim" ${S.sel.length === 1 ? '' : 'disabled'}>Éliminer ${S.sel.length ? nm(S.sel[0]) : 'ce joueur'}</button><button class="btn ghost" data-a="tie">Égalité</button>`;
  if (v.stage === 'tally') {
    const { rows, top, total, tie } = tally(v.ballots);
    return `${header()}<h2>Résultat du vote</h2><div class="panel tally">${rows.map(([id, c]) => `${av(P(id), 'sm')}<div><b>${nm(id)}</b><div class="bar"><i style="width:${(c / total) * 100}%"></i></div></div><b style="font-variant-numeric:tabular-nums">${c}</b>`).join('')}</div>
${
  tie
    ? `${script(holder('bouc') ? 'Égalité ! Le Bouc émissaire est sacrifié.' : 'Égalité ! Le capitaine tranche entre les ex æquo, ou personne n’est éliminé.')}${holder('bouc') ? `<button class="btn danger" data-a="tie">Sacrifier le Bouc émissaire</button>` : `${grid(top.map(P))}<button class="btn danger" data-a="elim" ${S.sel.length === 1 ? '' : 'disabled'}>Éliminer ${S.sel.length ? nm(S.sel[0]) : ''}</button><button class="btn ghost" data-a="noElim">Personne n’est éliminé</button>`}`
    : rows.length
      ? `${script(`Le village a choisi : ${P(top[0]).name}.`)}<button class="btn danger" data-a="elim" data-v="${top[0]}">Éliminer ${nm(top[0])}</button>`
      : `<button class="btn" data-a="noElim">Personne n’est éliminé</button>`
}`;
  }
  const id = v.voters[v.vi],
    p = P(id);
  if (v.stage === 'cover')
    return `${header()}<div class="cover"><span class="eyebrow">Vote ${v.vi + 1} sur ${v.voters.length}</span>${av(p, 'xl')}<h2>Donne le téléphone à ${esc(p.name)}</h2></div><button class="btn primary" data-a="vGo">Je suis ${esc(p.name)}</button>`;
  return `${header()}<h2>Ton vote, ${esc(p.name)}</h2><p class="muted">Qui veux-tu éliminer ?${S.captain === id ? ' Ta voix de capitaine compte double.' : ''}</p>${grid(
    alive().filter((q) => q.id !== id),
    { pub: true },
  )}<button class="btn primary" data-a="vOk" ${S.sel.length === 1 ? '' : 'disabled'}>Voter et cacher</button>`;
};
export const servante = () => {
  const t = P(S.pendingElim);
  return `${header()}<h2>Un instant…</h2>${script(`Le village a désigné ${t.name}. Avant qu’on révèle son rôle : la Servante dévouée veut-elle prendre sa place ?`, 'La Servante lève la main si elle veut se dévouer. Personne d’autre ne bouge.')}
<div class="choice"><button class="btn" data-a="serv" data-v="0">Personne ne se lève</button><button class="btn primary" data-a="serv" data-v="1">La Servante se dévoue</button></div>`;
};
export const verdict = () => {
  const a = S.announce,
    next = S.pend.length
      ? 'Un dernier souffle…'
      : winner()
        ? 'Voir le résultat'
        : S.after === 'vote2'
          ? 'Second vote'
          : 'La nuit tombe';
  if (a.idiot) {
    const p = P(a.idiot);
    return `${header()}<h2>Épargné !</h2>${script(`Le village voulait éliminer ${p.name}… mais c’est l’Idiot du village ! On l’épargne, il ne votera plus.`)}<div class="death">${av(p, 'lg')}<div><b>${esc(p.name)}</b><br><span class="camp village">Idiot du village</span></div></div><button class="btn primary" data-a="proceed">${next}</button>`;
  }
  if (!a.dead.length)
    return `${header()}<h2>Personne n’est éliminé</h2>${script('Le village n’a pas su se décider.')}<button class="btn primary" data-a="proceed">${next}</button>`;
  const anc = a.dead.some((d) => P(d.id).role === 'ancien' && d.cause === 'vote');
  const sv = a.servante ? `${P(a.servante).name}, la Servante dévouée, se révèle et prend secrètement son rôle. ` : '';
  return `${header()}<h2>Le village a tranché</h2>${script(`${sv}${deathSpeech(a.dead)}${anc ? ' Le village a tué son Ancien : les villageois perdent tous leurs pouvoirs.' : ''}`)}<div class="stack">${deathList(a.dead)}</div>
${a.servante ? `<div class="panel"><b>${nm(a.servante)} était la Servante dévouée.</b><span class="small muted">Elle a repris le rôle de l’éliminé. Le narrateur peut le voir dans le grimoire.</span></div>` : ''}
<button class="btn primary" data-a="proceed">${next}</button>`;
};
