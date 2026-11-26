// Scénarios ciblés sur des interactions de rôles délicates (port de .test/directed.js).
import { describe, it, expect, afterEach } from 'vitest';
import { mount } from './mount.js';

let current = null;
afterEach(() => {
  if (current) current.unmount();
  current = null;
});

/** Partie distribuée avec des rôles imposés (joueurs P0..Pn, ids p0..pn). */
async function setup(mode, roles) {
  const t = await mount();
  current = t;
  const { LG: L, A } = t;
  A.new();
  A.mode(mode);
  L.S.n = roles.length;
  L.S.comp = { loup: 1 };
  A.startDeal();
  for (let i = 0; i < roles.length; i++) {
    L.S.deal.name = 'P' + i;
    A.dealGo();
    L.S.deal.name = 'P' + i;
    A.reveal();
    A.hideRole();
  }
  L.S.players.forEach((p, i) => (p.role = roles[i]));
  return { ...t, L };
}

/** Joue une nuit en mode téléphone tournant ; choose(p, texte) agit pour chaque joueur. */
function playPass(t, choose) {
  const { L, A } = t;
  let g = 0;
  while (L.S.screen === 'night' && L.S.np !== 'end' && g++ < 200) {
    if (L.S.np === 'intro') {
      A.passStart();
      continue;
    }
    if (L.S.tstage === 'cover') {
      A.turnGo();
      continue;
    }
    const p = L.S.players.find((q) => q.id === L.S.turns[L.S.ti].pid);
    choose(p, t.app.textContent);
  }
}

/** Fin de nuit en mode narrateur sans victime des loups. */
function quietDawn(t) {
  t.L.S.acts.wolfFinal = null;
  t.L.S.acts.wolfResolved = true;
  t.L.dawn();
}

describe('scénarios dirigés', () => {
  it('Voleur qui prend Cupidon : choisit les amoureux au premier tour (mode tournant)', async () => {
    const t = await setup('pass', ['voleur', 'loup', 'villageois', 'villageois', 'villageois', 'villageois']);
    t.L.S.extra = ['cupidon', 'villageois'];
    t.A.startNight();
    let cupidPass = null;
    playPass(t, (p, txt) => {
      const S = t.L.S;
      if (/Voici les deux cartes/.test(txt)) {
        t.A.steal('0');
        return;
      }
      if (S.sub === 'stolen') {
        t.A.turnDone();
        return;
      }
      if (/Choisis les deux amoureux/.test(txt)) {
        cupidPass = S.pi;
        t.A.pick('p1');
        t.A.pick('p2');
        t.A.actOk();
        return;
      }
      const b = [...t.app.querySelectorAll('[data-a="pick"]')].find((b) => !b.disabled);
      if (b) t.A.pick(b.dataset.v);
      t.A.actOk();
    });
    expect(t.L.S.lovers).toBeTruthy();
    expect(cupidPass).toBe(0);
    expect(t.errs).toEqual([]);
  });

  it('GML : seconde victime = victime principale soignée par la Sorcière -> survit', async () => {
    const t = await setup('narr', ['gml', 'loup', 'sorciere', 'villageois', 'villageois', 'villageois', 'villageois']);
    t.A.startNight();
    const S = t.L.S;
    S.acts.wolfFinal = 'p3';
    S.acts.wolfResolved = true;
    S.acts.gml = 'p3';
    S.acts.heal = true;
    t.L.dawn();
    expect(t.L.S.players[3].alive).toBe(true);
  });

  it('Chevalier dévoré par la seconde victime du GML -> épée rouillée', async () => {
    const t = await setup('narr', ['gml', 'loup', 'chevalier', 'villageois', 'villageois', 'villageois', 'villageois']);
    t.A.startNight();
    const S = t.L.S;
    S.acts.wolfFinal = 'p4';
    S.acts.wolfResolved = true;
    S.acts.gml = 'p2';
    t.L.dawn();
    // premier loup à gauche du chevalier (siège 2) : p0 en faisant le tour
    expect(t.L.S.rust).toBe('p0');
    t.A.proceed();
    if (t.L.S.captainOpt) t.A.mayorSkip();
    t.A.toVote();
    t.A.noElim();
    t.A.proceed();
    quietDawn(t);
    expect(t.L.S.players[0].alive).toBe(false);
  });

  it('Petite Fille surprise : la Sorcière la voit comme victime et la sauve', async () => {
    const t = await setup('pass', ['loup', 'petitefille', 'sorciere', 'villageois', 'villageois', 'villageois']);
    t.A.startNight();
    const S = t.L.S;
    S.acts.wolfVotes = { p0: 'p3' };
    S.acts.spyCaught = true;
    S.heal = true;
    S.sel = [];
    // amène le téléphone à la Sorcière
    t.A.passStart();
    while (t.L.S.players.find((q) => q.id === t.L.S.turns[t.L.S.ti].pid).role !== 'sorciere') t.L.S.ti++;
    t.A.turnGo();
    expect(t.app.querySelector('.death').textContent).toMatch(/P1/);
    t.A.heal();
    t.A.actOk();
    t.L.dawn();
    expect(t.L.S.players[1].alive).toBe(true);
    expect(t.L.S.players[3].alive).toBe(true);
  });

  it('Servante qui reprend le Chasseur : pas de tir pour la victime au rôle caché', async () => {
    const t = await setup('narr', [
      'loup',
      'chasseur',
      'servante',
      'villageois',
      'villageois',
      'villageois',
      'villageois',
    ]);
    t.A.startNight();
    quietDawn(t);
    t.A.proceed();
    if (t.L.S.screen === 'mayor') t.A.mayorSkip();
    t.A.toVote();
    t.A.voteHand();
    t.A.elim('p1');
    expect(t.L.S.screen).toBe('servante');
    t.A.serv('1');
    expect(t.L.S.pend.some((e) => e.type === 'hunter')).toBe(false);
    expect(t.L.S.players[2].role).toBe('chasseur');
  });

  it('Ange éliminé au second vote du Juge le jour 1 : ne gagne pas', async () => {
    const t = await setup('narr', ['loup', 'ange', 'juge', 'villageois', 'villageois', 'villageois', 'villageois']);
    t.A.startNight();
    t.L.S.judgeNext = true;
    quietDawn(t);
    t.A.proceed();
    if (t.L.S.screen === 'mayor') t.A.mayorSkip();
    t.A.toVote();
    t.A.voteHand();
    t.A.elim('p3');
    t.A.proceed();
    expect(t.L.S.secondVote).toBe(true);
    t.A.voteHand();
    t.A.elim('p1');
    expect(t.L.S.angelWon).toBe(false);
  });

  it('Renard avec seulement deux autres joueurs vivants : peut valider', async () => {
    const t = await setup('narr', ['loup', 'renard', 'villageois', 'villageois']);
    t.A.startNight();
    t.L.S.players[3].alive = false;
    t.L.S.step = 0;
    t.A.next();
    const NST = ['intro', 'voleur', 'cupid', 'lovers', 'family', 'enfant', 'chien', 'guard', 'seer', 'fox'];
    while (['intro', 'guard', 'seer'].includes(NST[t.L.S.step]) && t.L.S.step < 9) t.A.next();
    t.A.pick('p0');
    t.A.pick('p2');
    const b = t.app.querySelector('[data-a="foxOk"]');
    expect(b).toBeTruthy();
    expect(b.disabled).toBe(false);
  });

  it('Mode narrateur : les amoureux se reconnaissent en faisant tourner le téléphone', async () => {
    const t = await setup('narr', ['cupidon', 'loup', 'villageois', 'villageois', 'villageois', 'villageois']);
    t.A.startNight();
    t.A.next(); // intro -> cupid
    t.A.pick('p2');
    t.A.pick('p4');
    t.A.cupidOk();
    expect(t.L.S.screen).toBe('night');
    t.A.infoPass();
    const seen = {};
    let g = 0;
    while (t.L.S.info && t.L.S.info.stage !== 'end' && g++ < 50) {
      const id = t.L.S.info.order[t.L.S.info.i];
      t.A.infoGo();
      seen[id] = t.app.textContent;
      t.A.infoHide();
    }
    expect(Object.keys(seen).length).toBe(6);
    expect(seen.p2).toContain('Tu es amoureux de P4');
    expect(seen.p4).toContain('Tu es amoureux de P2');
    expect(seen.p3).toContain('tu n’es pas amoureux');
    t.A.next();
    expect(t.L.S.info).toBe(null);
  });

  it('Capitaine tiré au sort, successeur tiré au sort', async () => {
    const t = await setup('narr', ['loup', 'villageois', 'villageois', 'villageois', 'villageois', 'villageois']);
    t.L.S.captainPick = 'hasard';
    t.A.startNight();
    quietDawn(t);
    t.A.proceed();
    expect(t.L.S.screen).toBe('mayor');
    t.A.mayorDraw();
    const cap = t.L.S.sub;
    expect(cap).toBeTruthy();
    t.A.mayorOk();
    expect(t.L.S.captain).toBe(cap);
    expect(t.L.S.screen).toBe('day');
    t.A.toVote();
    t.A.voteHand();
    t.A.elim(cap);
    t.A.proceed();
    expect(t.L.S.screen).toBe('pend');
    t.A.succDraw();
    t.A.succ();
    const c2 = t.L.S.captain;
    expect(c2).not.toBe(cap);
    expect(t.L.S.players.find((p) => p.id === c2).alive).toBe(true);
  });
});
