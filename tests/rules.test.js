// Tests unitaires des règles pures (sans DOM).
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { S, fresh, resetState } from '../src/state.js';
import { winner, kill, resolveWolves, newActs, isWolf, campOf } from '../src/rules.js';
import { suggest, cardCount, nonVilCards } from '../src/roles.js';

/** Installe une table de joueurs p0..pn avec les rôles donnés. */
function table(roles, extra = {}) {
  resetState(
    Object.assign(fresh(), {
      screen: 'day',
      night: 2,
      day: 2,
      angelOver: true,
      players: roles.map((role, i) => ({ id: 'p' + i, seat: i, name: 'J' + i, role, alive: true, ancienLife: 1 })),
      ...extra,
    }),
  );
}
const realRandom = Math.random;
beforeEach(() => table([]));
afterEach(() => {
  Math.random = realRandom;
});

describe('winner', () => {
  it('village quand aucun loup ne survit', () => {
    table(['loup', 'villageois', 'voyante']);
    S.players[0].alive = false;
    expect(winner()).toBe('village');
  });
  it('loups dès qu’ils sont aussi nombreux que les autres', () => {
    table(['loup', 'loup', 'villageois', 'villageois', 'voyante']);
    expect(winner()).toBe(null);
    S.players[4].alive = false;
    expect(winner()).toBe('loups');
  });
  it('le Loup Blanc vivant bloque la victoire des loups ; seul survivant, il gagne', () => {
    table(['loupblanc', 'loup', 'villageois']);
    S.players[2].alive = false;
    expect(winner()).toBe(null);
    S.players[1].alive = false;
    expect(winner()).toBe('loupblanc');
  });
  it('amoureux de camps opposés, derniers survivants', () => {
    table(['loup', 'villageois', 'villageois'], { lovers: ['p0', 'p1'] });
    S.players[2].alive = false;
    expect(winner()).toBe('amoureux');
  });
  it('joueur de flûte quand tous les survivants sont charmés', () => {
    table(['flutiste', 'loup', 'villageois', 'villageois']);
    S.players[1].charmed = true;
    S.players[2].charmed = true;
    expect(winner()).toBe(null);
    S.players[3].charmed = true;
    expect(winner()).toBe('flutiste');
  });
  it('ange prioritaire, personne si tout le monde est mort', () => {
    table(['loup', 'villageois']);
    S.players.forEach((p) => (p.alive = false));
    expect(winner()).toBe('personne');
    S.angelWon = true;
    expect(winner()).toBe('ange');
  });
});

describe('kill', () => {
  it('l’amoureux meurt de chagrin, et le Chasseur tire', () => {
    table(['loup', 'chasseur', 'villageois', 'villageois'], { lovers: ['p2', 'p1'] });
    const dead = kill([{ id: 'p2', cause: 'loups' }]);
    expect(dead).toEqual([
      { id: 'p2', cause: 'loups', hidden: undefined },
      { id: 'p1', cause: 'chagrin' },
    ]);
    expect(S.players[1].alive).toBe(false);
    expect(S.pend).toEqual([{ type: 'hunter', id: 'p1' }]);
    expect(S.log).toHaveLength(2);
  });
  it('ne tue pas deux fois, transmet le capitanat, rend l’Enfant sauvage loup', () => {
    table(['loup', 'enfant', 'villageois', 'villageois'], { captain: 'p2' });
    S.players[1].model = 'p2';
    const dead = kill([
      { id: 'p2', cause: 'vote' },
      { id: 'p2', cause: 'poison' },
    ]);
    expect(dead).toHaveLength(1);
    expect(S.pend).toEqual([{ type: 'captain', id: 'p2' }]);
    expect(S.players[1].wild).toBe(true);
    expect(isWolf(S.players[1])).toBe(true);
    expect(campOf(S.players[1])).toBe('loups');
  });
  it('la mort d’un loup prive le Grand Méchant Loup de sa seconde victime', () => {
    table(['gml', 'loup', 'villageois', 'villageois']);
    kill([{ id: 'p1', cause: 'vote' }]);
    expect(S.wolfDied).toBe(true);
  });
});

describe('resolveWolves', () => {
  it('la victime est celle qui a le plus de voix vivantes', () => {
    table(['loup', 'loup', 'loup', 'villageois', 'villageois', 'voyante'], { acts: newActs() });
    S.acts.wolfVotes = { p0: 'p3', p1: 'p3', p2: 'p4' };
    expect(resolveWolves()).toBe('p3');
    expect(S.acts.wolfResolved).toBe(true);
    // déjà résolu : le résultat est figé
    S.acts.wolfVotes = { p0: 'p4' };
    expect(resolveWolves()).toBe('p3');
  });
  it('égalité tranchée au hasard, votes sur un mort ignorés', () => {
    table(['loup', 'loup', 'villageois', 'villageois', 'voyante'], { acts: newActs() });
    S.players[4].alive = false;
    S.acts.wolfVotes = { p0: 'p2', p1: 'p3', p2: 'p4' };
    Math.random = () => 0.99;
    expect(resolveWolves()).toBe('p3');
  });
  it('aucune victime sans vote', () => {
    table(['loup', 'villageois'], { acts: newActs() });
    expect(resolveWolves()).toBe(null);
  });
});

describe('composition', () => {
  it('composition conseillée valide pour 4 à 24 joueurs', () => {
    for (let n = 4; n <= 24; n++) {
      const c = suggest(n);
      expect(nonVilCards(c)).toBeLessThanOrEqual(n);
      expect(c.loup).toBeGreaterThan(0);
    }
    expect(cardCount({ soeurs: 1 }, 'soeurs')).toBe(2);
    expect(cardCount({ loup: 3 }, 'loup')).toBe(3);
  });
});
