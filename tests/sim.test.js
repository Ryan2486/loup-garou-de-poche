// Simulation de parties complètes au hasard : on clique sur les boutons [data-a] comme un joueur
// et on vérifie des invariants de règles à chaque pas (port de .test/sim.js).
// LG_SIM_GAMES = parties par mode (défaut 60), LG_SIM_SEED = graine (défaut 12345).
import { describe, it, expect } from 'vitest';
import { mount } from './mount.js';

const GAMES = +(process.env.LG_SIM_GAMES || 60);
const SEED = +(process.env.LG_SIM_SEED || 12345);

const SPECIALS = [
  'infect',
  'gml',
  'voyante',
  'sorciere',
  'chasseur',
  'cupidon',
  'salvateur',
  'petitefille',
  'ancien',
  'idiot',
  'bouc',
  'renard',
  'ours',
  'chevalier',
  'corbeau',
  'juge',
  'servante',
  'soeurs',
  'freres',
  'villvill',
  'enfant',
  'chienloup',
  'voleur',
  'loupblanc',
  'flutiste',
  'ange',
  'sectaire',
];
const WOLFC = ['loup', 'infect', 'gml', 'loupblanc'];
const NONPROG = new Set(['pick', 'pick2', 'flag', 'heal']);
const BLACK = new Set([
  'say',
  'grim',
  'grimOpen',
  'grimClose',
  'grimQuit',
  'quit',
  'tgo',
  'tplus',
  'tmin',
  'replay',
  'new',
  'go',
  'tts',
  'resume',
]);

/** Lance GAMES parties dans un mode ; renvoie stats et anomalies. */
async function runAll(mode) {
  let seed = SEED + (mode === 'pass' ? 1 : 0);
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const ri = (n) => Math.floor(rnd() * n);
  const pick = (a) => a[ri(a.length)];
  const issues = {};
  let issueCount = 0;
  function issue(kind, msg, ctx) {
    issueCount++;
    const o = (issues[kind] = issues[kind] || {});
    const e = (o[msg] = o[msg] || { n: 0, ex: [] });
    e.n++;
    if (e.ex.length < 3) e.ex.push(ctx || '');
  }
  const stats = {
    games: 0,
    ends: {},
    modes: { pass: 0, narr: 0 },
    roles: {},
    steps: 0,
    maxNight: 0,
    secret: 0,
    hand: 0,
    servante: 0,
    idiot: 0,
    vote2: 0,
    steal: 0,
    infect: 0,
    rust: 0,
    spy: 0,
    white: 0,
    gml: 0,
    ange: 0,
    bouc: 0,
    succ: 0,
    shoot: 0,
  };

  async function runGame(g) {
    const t = await mount({ seed: seed + g * 7919 });
    const { LG, app, errs } = t;
    const S = () => LG.S;
    const ctx = () =>
      `game ${g} mode=${S().mode} screen=${S().screen} night=${S().night} day=${S().day} step=${S().mode === 'narr' ? S().step : S().np + '/' + S().pi + '/' + S().ti + '/' + S().tstage}`;
    const btns = (sel) => [...app.querySelectorAll(sel || '[data-a]')];
    const click = (b) => {
      b.click();
      stats.steps++;
    };
    const byA = (a, v) => btns(`[data-a="${a}"]` + (v != null ? `[data-v="${v}"]` : '')).filter((b) => !b.disabled);
    const doClick = (a, v) => {
      const b = byA(a, v)[0];
      if (!b) {
        issue('harness', `no button ${a}/${v}`, ctx());
        return false;
      }
      click(b);
      return true;
    };
    try {
      // ---- setup ----
      doClick('new');
      if (S().screen !== 'setup') {
        issue('flow', 'not on setup', ctx());
        return;
      }
      const n = 5 + ri(14);
      while (S().n < n) doClick('n', '1');
      while (S().n > n) doClick('n', '-1');
      doClick('mode', mode);
      stats.modes[mode]++;
      if (rnd() < 0.2) doClick('capOpt');
      if (S().captainOpt && rnd() < 0.5) doClick('capPick', 'hasard');
      if (rnd() < 0.7) doClick('clearRoles');
      const focus = SPECIALS[g % SPECIALS.length];
      const want = new Set([focus]);
      SPECIALS.forEach((r) => {
        if (rnd() < 0.25) want.add(r);
      });
      SPECIALS.forEach((r) => {
        const on = !!S().comp[r];
        if (on !== want.has(r)) doClick('tog', r);
      });
      const wl = 1 + ri(Math.max(1, Math.floor(n / 4)));
      while ((S().comp.loup || 0) < wl) doClick('wolf', '1');
      while ((S().comp.loup || 0) > wl) doClick('wolf', '-1');
      // make valid
      let guard = 0;
      while (byA('startDeal').length === 0 && guard++ < 60) {
        const on = SPECIALS.filter((r) => S().comp[r] && r !== focus);
        const wolves = WOLFC.reduce((s, r) => s + (S().comp[r] ? (r === 'loup' ? S().comp.loup : 1) : 0), 0);
        if (wolves < 1) doClick('wolf', '1');
        else if (wolves >= n - wolves && (S().comp.loup || 0) > 0) doClick('wolf', '-1');
        else if (on.length) doClick('tog', pick(on));
        else if (S().comp[focus]) doClick('tog', focus);
        else doClick('wolf', '-1');
      }
      if (!byA('startDeal').length) {
        issue('harness', 'cannot make valid setup', ctx());
        return;
      }
      Object.keys(S().comp).forEach((r) => {
        if (S().comp[r]) stats.roles[r] = (stats.roles[r] || 0) + 1;
      });
      doClick('startDeal');
      // ---- deal ----
      let k = 0;
      while (S().screen === 'deal' && k++ < 500) {
        const d = S().deal;
        if (d.stage === 'cover') doClick('dealGo');
        else if (d.stage === 'id') {
          const inp = document.getElementById('pname');
          inp.value = rnd() < 0.1 ? '' : 'J' + d.i + (rnd() < 0.1 ? ' <b>&"x' : '');
          inp.dispatchEvent(new window.Event('input', { bubbles: true }));
          if (!inp.value) {
            inp.value = 'Z' + d.i;
            inp.dispatchEvent(new window.Event('input', { bubbles: true }));
          }
          doClick('reveal');
        } else doClick('hideRole');
      }
      if (S().screen !== 'dealt') {
        issue('flow', 'deal did not finish', ctx());
        return;
      }
      if (S().players.length !== n) issue('rule', 'player count mismatch', ctx());
      // roles in play vs deck
      const wolvesInPlay = S().players.filter((p) => WOLFC.includes(p.role)).length;
      if (!wolvesInPlay && !(S().players.some((p) => p.role === 'voleur') && S().extra.some((r) => WOLFC.includes(r))))
        issue('rule', 'no wolf card dealt and voleur cannot get one', ctx() + ' extra=' + S().extra);
      else if (!wolvesInPlay)
        issue('rule-soft', 'all wolf cards are off-table (voleur may take)', ctx() + ' extra=' + S().extra);
      doClick('startNight');

      // ---- main loop ----
      let steps = 0;
      let narrStepNight = -1,
        narrLastStep = -1;
      let pendingRust = null; // {night, chevalier}
      let lastLogLen = 0;
      while (S().screen !== 'end' && steps++ < 6000) {
        const s = S();
        if (errs.length) break;
        // ---- invariants ----
        const html = app.innerHTML,
          txt = app.textContent;
        if (/undefined|NaN/.test(html))
          issue(
            'text',
            'undefined/NaN in html',
            ctx() + ' ' + (html.match(/.{0,60}(undefined|NaN).{0,40}/) || [''])[0],
          );
        if (/\bnull\b/.test(txt))
          issue('text', 'null in text', ctx() + ' ' + (txt.match(/.{0,60}null.{0,40}/) || [''])[0]);
        for (let i = lastLogLen; i < s.log.length; i++) {
          if (/undefined|\bnull\b|NaN/.test(s.log[i])) issue('text', 'bad log', ctx() + ' ' + s.log[i]);
        }
        lastLogLen = s.log.length;
        if (s.lovers) {
          const [a, b] = s.lovers.map((id) => s.players.find((p) => p.id === id));
          if (a.alive !== b.alive) issue('rule', 'lovers not dying together', ctx());
        }
        btns('[data-a="pick"],[data-a="pick2"]').forEach((b) => {
          const p = s.players.find((q) => q.id === b.dataset.v);
          if (!p || !p.alive) issue('rule', 'dead/unknown player pickable', ctx() + ' ' + b.dataset.v);
        });
        if (['night', 'day', 'vote', 'mayor'].includes(s.screen)) {
          const wn = LG.winner();
          if (wn && s.screen !== 'night') issue('rule', 'game continues though winner=' + wn, ctx());
          if (s.captain && !s.players.find((p) => p.id === s.captain).alive && s.screen !== 'night')
            issue('rule', 'dead captain', ctx());
        }
        // extra rule checks
        if (s.players.filter((p) => p.infected && p.id !== s.servedBy).length > 1)
          issue('rule', 'more than one infection', ctx());
        if (s.log.filter((l) => /la Sorcière sauve/.test(l)).length > 1) issue('rule', 'heal used twice', ctx());
        if (s.log.filter((l) => /la Sorcière empoisonne/.test(l)).length > 1) issue('rule', 'poison used twice', ctx());
        if (s.screen === 'night' && s.wolfDied && /Ta seconde victime|Choisis une seconde victime/.test(txt))
          issue('rule', 'GML acts after a wolf died', ctx());
        if (s.screen === 'night' && s.acts && s.acts.guard && s.acts.guard === s.guardLast)
          issue('rule', 'salvateur same player twice', ctx());
        if (s.screen === 'night' && s.mode === 'narr' && s.night > 1 && /Voleur, réveille|Cupidon, réveille/.test(txt))
          issue('rule', 'night1 role acts later', ctx());
        // pass-mode act checks
        if (s.screen === 'night' && s.mode === 'pass' && s.np === 'turns') {
          const t = s.turns[s.ti];
          const p = s.players.find((q) => q.id === t.pid);
          if (!p.alive) issue('rule', 'dead player gets phone', ctx());
          Object.entries(s.acts.done).forEach(([, arr]) => {
            if (new Set(arr).size !== arr.length) issue('rule', 'player acted twice ' + arr, ctx());
          });
          if (s.tstage === 'act') {
            const h2 = (app.querySelector('h2') || {}).textContent || '';
            const isPackScreen =
              /Loup|Grand|Infect/.test(h2) &&
              btns('[data-a="actOk"]').length &&
              app.textContent.includes('Qui dévores-tu');
            if (isPackScreen) {
              btns('[data-a="pick"]').forEach((b) => {
                if (LG.isWolf(s.players.find((q) => q.id === b.dataset.v)))
                  issue('rule', 'wolf can target wolf in pack vote', ctx());
              });
              if (!LG.isWolf(p)) issue('rule', 'non-wolf sees pack screen', ctx());
            }
            if (LG.isWolf(p) && /Tu dors/.test(h2) && t.pass !== 1 && app.textContent) {
              const nw = s.players.filter((q) => q.alive && !LG.isWolf(q)).length;
              if (nw && !(s.acts.done[p.id] || []).includes('wolf'))
                issue('rule', 'wolf sleeps instead of hunting', ctx() + ' ' + p.role);
            }
          }
        }
        if (s.screen === 'night' && s.mode === 'narr') {
          if (narrStepNight !== s.night) {
            narrStepNight = s.night;
            narrLastStep = -1;
          }
          if (s.step < narrLastStep) issue('rule', 'narr step went backwards', ctx());
          narrLastStep = s.step;
          const NST = [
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
          if (NST[s.step] === 'wolves')
            btns('[data-a="pick"]').forEach((b) => {
              if (LG.isWolf(s.players.find((q) => q.id === b.dataset.v)))
                issue('rule', 'wolf can target wolf (narr)', ctx());
            });
        }
        if (s.screen === 'vote' && s.vote && s.vote.method === 'secret' && s.vote.voters && s.vote.stage !== 'tally') {
          const p = s.players.find((q) => q.id === s.vote.voters[s.vote.vi]);
          if (!p.alive) issue('rule', 'dead voter', ctx());
          if (p.idiotRevealed) issue('rule', 'revealed idiot votes', ctx());
        }
        // ---- choose action ----
        const all = btns().filter((b) => !b.disabled && !BLACK.has(b.dataset.a));
        const prog = all.filter((b) => !NONPROG.has(b.dataset.a));
        const picks = all.filter((b) => NONPROG.has(b.dataset.a));
        if (!all.length) {
          issue('stuck', 'no enabled button', ctx() + ' ' + txt.slice(0, 200));
          break;
        }
        let b;
        if (!prog.length || (picks.length && rnd() < 0.45)) b = pick(picks.length ? picks : prog);
        else {
          // bias: prefer confirm over skip, avoid endless ties
          const nonSkip = prog.filter((x) => !['tie', 'noElim', 'mayorSkip'].includes(x.dataset.a) || rnd() < 0.15);
          b = pick(nonSkip.length ? nonSkip : prog);
        }
        const a = b.dataset.a,
          v = b.dataset.v;
        if (a === 'voteSecret') stats.secret++;
        if (a === 'voteHand') stats.hand++;
        if (a === 'serv' && v === '1') stats.servante++;
        if (a === 'steal') stats.steal++;
        if (a === 'spy' && v === '1') stats.spy++;
        if (a === 'succ') stats.succ++;
        if (a === 'shoot') stats.shoot++;
        const before = {
          players: JSON.parse(JSON.stringify(s.players)),
          screen: s.screen,
          night: s.night,
          day: s.day,
          acts: s.acts && JSON.parse(JSON.stringify(s.acts)),
          rust: s.rust,
          secondVote: s.secondVote,
          captain: s.captain,
          angelOver: s.angelOver,
          powersLost: s.powersLost,
          lovers: s.lovers,
          servanteUsed: s.servanteUsed,
        };
        try {
          click(b);
        } catch (e) {
          errs.push('click threw ' + e.stack);
        }
        const s2 = S();
        // post-checks
        if (a === 'dawn') {
          const dead = s2.announce.dead;
          dead.forEach((d) => {
            const bp = before.players.find((p) => p.id === d.id);
            if (!bp.alive) issue('rule', 'dead player killed again', ctx());
          });
          // ange
          if (
            before.night === 1 &&
            dead.some((d) => before.players.find((p) => p.id === d.id).role === 'ange') &&
            !before.angelOver &&
            s2.winner !== 'ange' &&
            !s2.angelWon
          )
            issue('rule', 'angel died night 1 but no win', ctx());
          // rust: chevalier devoured -> next dawn a wolf dies (if any)
          const ch = dead.find(
            (d) => d.cause === 'loups' && before.players.find((p) => p.id === d.id).role === 'chevalier',
          );
          if (pendingRust && pendingRust.night === before.night - 1) {
            const r = dead.find((d) => d.cause === 'rouille');
            const tw = before.players.find((p) => p.id === pendingRust.wolf);
            if (!r && tw && tw.alive) issue('rule', 'rust did not kill the infected wolf', ctx());
            if (r) stats.rust++;
            if (r && r.id !== pendingRust.wolf) issue('rule', 'rust killed another wolf', ctx());
            if (r && !LG.isWolf(before.players.find((p) => p.id === r.id)))
              issue('rule', 'rust killed non-wolf', ctx());
            pendingRust = null;
          }
          if (ch && !before.powersLost) {
            pendingRust = { night: before.night, wolf: s2.rust };
            if (!s2.rust && s2.players.some((p) => p.alive && LG.isWolf(p)))
              issue('rule', 'knight devoured but no rust target', ctx());
          }
          if (
            before.acts.infect &&
            s2.players.some((p) => p.infected && !before.players.find((q) => q.id === p.id).infected)
          )
            stats.infect++;
          if (dead.some((d) => d.cause === 'blanc')) stats.white++;
          // GML second victim with witch heal of same target
          dead.forEach((d) => {
            const bp = before.players.find((p) => p.id === d.id);
            if (d.cause === 'blanc' && !LG.isWolf(bp)) issue('rule', 'white wolf killed non-wolf', ctx());
            if (d.cause === 'loups' && LG.isWolf(bp)) issue('rule', 'wolves killed a wolf', ctx());
          });
          // healed / guarded target must survive wolves
          const tgt = before.acts.wolfFinal;
          if (
            tgt &&
            (before.acts.guard === tgt || before.acts.heal) &&
            !before.acts.spyCaught &&
            dead.some((d) => d.id === tgt && d.cause === 'loups')
          )
            issue('rule', 'protected/healed target died', ctx() + ' gml=' + before.acts.gml);
          if (before.acts.gml && before.acts.gml !== tgt) stats.gml++;
        }
        if (a === 'succ' && !(s2.captain && s2.players.find((p) => p.id === s2.captain).alive))
          issue('rule', 'successor dead', ctx());
        if (a === 'vOk' && s2.vote.stage === 'tally') {
          const t = {};
          Object.entries(s2.vote.ballots).forEach(([vo, x]) => (t[x] = (t[x] || 0) + (vo === s2.captain ? 2 : 1)));
          if (s2.raven && s2.players.find((p) => p.id === s2.raven).alive) t[s2.raven] = (t[s2.raven] || 0) + 2;
          const shown = [...app.querySelectorAll('.tally > b')]
            .map((x) => +x.textContent)
            .sort()
            .join();
          const exp = Object.values(t).sort().join();
          if (shown !== exp) issue('rule', 'tally mismatch', ctx() + ' ' + shown + ' vs ' + exp);
        }
        if (a === 'elim' || a === 'serv' || a === 'tie') {
          if (s2.screen === 'verdict') {
            const ad = s2.announce;
            if (ad.idiot) stats.idiot++;
            (ad.dead || []).forEach((d) => {
              const bp = before.players.find((p) => p.id === d.id);
              if (bp.role === 'ancien' && d.cause === 'vote' && !d.hidden && !s2.powersLost)
                issue('rule', 'ancien voted but powers not lost', ctx());
              if (
                d.cause === 'vote' &&
                bp.role === 'ange' &&
                before.day === 1 &&
                !before.secondVote &&
                !before.angelOver &&
                !s2.angelWon
              )
                issue('rule', 'angel first vote no win', ctx());
              if (d.hidden && s2.pend.some((e) => e.type === 'hunter' && e.id === d.id))
                issue('rule', 'servante: hidden role revealed via hunter pend', ctx());
            });
            if (a === 'tie' && ad.dead.length) stats.bouc++;
            if (before.secondVote) stats.vote2++;
          }
        }
        if (s2.screen === 'end') {
          const wn = LG.winner();
          if (wn !== s2.winner) issue('rule', 'end winner mismatch', ctx());
          stats.ends[s2.winner] = (stats.ends[s2.winner] || 0) + 1;
          if (s2.winner === 'ange') stats.ange++;
          const al = s2.players.filter((p) => p.alive);
          // independent sanity
          if (s2.winner === 'village' && al.some(LG.isWolf)) issue('rule', 'village wins with wolves alive', ctx());
          if (s2.winner === 'loups') {
            const wv = al.filter(LG.isWolf).length;
            if (wv < al.length - wv) issue('rule', 'wolves win without majority', ctx());
          }
          if (/undefined|NaN/.test(app.innerHTML)) issue('text', 'undefined on end', ctx());
        }
        if (s2.night > stats.maxNight) stats.maxNight = s2.night;
        if (s2.night > 60) {
          issue('stuck', 'game too long (>60 nights)', ctx());
          break;
        }
      }
      if (errs.length) issue('exception', errs[0].split('\n').slice(0, 4).join(' / '), ctx());
      else if (S().screen !== 'end' && steps >= 6000) issue('stuck', 'step cap', ctx());
      if (S().screen === 'end') stats.games++;
    } finally {
      t.unmount();
    }
  }

  for (let g = 0; g < GAMES; g++) {
    try {
      await runGame(g);
    } catch (e) {
      issue('harness-ex', e.stack.split('\n').slice(0, 3).join(' / '), 'game ' + g);
    }
  }
  return { stats, issues, issueCount };
}

function report(issues) {
  const out = [];
  for (const k in issues) {
    out.push('== ' + k);
    for (const m in issues[k]) {
      const e = issues[k][m];
      out.push(`   ${e.n}x ${m} | ${e.ex.join(' || ')}`);
    }
  }
  return out.join('\n');
}

describe('simulation de parties complètes', () => {
  for (const mode of ['narr', 'pass']) {
    it(`${GAMES} parties en mode ${mode} sans anomalie`, async () => {
      const { stats, issues, issueCount } = await runAll(mode);
      expect(issueCount, report(issues)).toBe(0);
      expect(stats.games).toBe(GAMES);
    });
  }
});
