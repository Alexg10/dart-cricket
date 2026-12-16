import { describe, expect, it } from 'vitest';
import { award, compute, lastElection, lastPlaces, seriesWins, shameStats, turnStats, type Config, type GameEvent, totalMarks, turnSummary } from './rules.ts';

const d = (n: number, m = 1): GameEvent => ({ t: 'd', n, m });
const e: GameEvent = { t: 'e' };
const cut: Config = { players: ['A', 'B', 'C'], mode: 'cut' };
const std: Config = { players: ['A', 'B'], mode: 'std' };

describe('marques', () => {
  it('un triple ferme le numéro', () => {
    const st = compute(cut, [d(20, 3)]);
    expect(st.marks[0][20]).toBe(3);
    expect(st.scores).toEqual([0, 0, 0]);
  });

  it('au-delà de 3 marques, le surplus seul compte en points', () => {
    const st = compute(cut, [d(20, 2), d(20, 3)]);
    expect(st.marks[0][20]).toBe(3);
    expect(st.scores).toEqual([0, 40, 40]);
  });

  it('pas plus de 3 fléchettes par tour', () => {
    const st = compute(cut, [d(20), d(20), d(20), d(19)]);
    expect(st.darts).toHaveLength(3);
    expect(st.marks[0][19]).toBe(0);
  });
});

describe('cut-throat', () => {
  it("les points vont aux seuls joueurs qui n'ont pas fermé", () => {
    const st = compute(cut, [d(20, 3), e, d(20, 3), e, e, d(20, 3)]);
    expect(st.scores).toEqual([0, 0, 60]);
  });

  it('un numéro fermé par tout le monde ne rapporte plus rien', () => {
    const st = compute(cut, [d(20, 3), e, d(20, 3), e, d(20, 3), e, d(20, 3)]);
    expect(st.scores).toEqual([0, 0, 0]);
  });

  it('le premier qui ferme tout avec le score le plus bas gagne', () => {
    const all = [d(20, 3), d(19, 3), d(18, 3), e, e, e, d(17, 3), d(16, 3), d(15, 3), e, e, e, d(25, 2), d(25)];
    expect(compute(cut, all).winner).toBe(0);
  });
});

describe('classique', () => {
  it('les points vont au lanceur', () => {
    const st = compute(std, [d(20, 3), d(20, 3)]);
    expect(st.scores).toEqual([60, 0]);
  });

  it('tout fermé mais moins de points : pas encore gagné', () => {
    const st = compute(std, [
      e, d(20, 3), d(20, 3), e, // B ferme le 20 et marque 60
      d(20, 3), d(19, 3), d(18, 3), e, e,
      d(17, 3), d(16, 3), d(15, 3), e, e,
      d(25, 2), d(25), // A ferme tout, mais 0 < 60
    ]);
    expect(st.scores).toEqual([0, 60]);
    expect(st.winner).toBe(-1);
  });
});

describe('récompenses', () => {
  const darts = (evs: GameEvent[]) => compute(cut, evs).darts;
  it('White Horse', () => expect(award(darts([d(20, 3), d(19, 3), d(18, 3)]))?.[0]).toBe('WHITE HORSE'));
  it('Three in a bed', () => expect(award(darts([d(20, 3), d(20, 3), d(20, 3)]))?.[0]).toBe('THREE IN A BED'));
  it('Hat trick', () => expect(award(darts([d(25), d(25, 2), d(25)]))?.[0]).toBe('HAT TRICK'));
  it('5 marks', () => expect(award(darts([d(20, 3), d(19, 2), d(0)]))?.[0]).toBe('5 MARKS'));
  it('rien sous 5 marques', () => expect(award(darts([d(20, 2), d(19, 2), d(0)]))).toBeNull());
  it('les touches sur un numéro mort ne comptent pas', () => {
    const st = compute(std, [d(20, 3), e, d(20, 3), e, d(20, 3), d(19, 2)]);
    expect(totalMarks(st.darts)).toBe(2);
  });
});

describe('résumé du tour', () => {
  it('tour vide', () => expect(turnSummary('Léa', [], 'cut')).toBe('Léa : rien'));
  it('marques et points', () => {
    const st = compute(cut, [d(20, 2), d(20, 3)]);
    expect(turnSummary('Léa', st.darts, 'cut')).toBe('Léa : 5 marques, +40 aux autres');
  });
});

describe('tours à zéro', () => {
  const miss = d(0);
  it("compte les tours à zéro d'affilée, une touche remet à zéro", () => {
    expect(turnStats(cut, [miss, miss, miss, e]).streak).toEqual([1, 0, 0]);
    // A rate tout deux fois de suite (B et C passent), puis A touche
    const two = [miss, e, d(20), e, d(20), e, miss, miss, e, d(20), e, d(19), e];
    expect(turnStats(cut, two).streak[0]).toBe(2);
    expect(turnStats(cut, [...two, d(20), miss, e]).streak[0]).toBe(0);
  });
  it('Entrée sans rien saisir compte comme un tour à zéro', () => {
    expect(turnStats(cut, [e]).streak[0]).toBe(1);
  });
  it('un seul raté dans un tour avec une touche : pas de zéro', () => {
    expect(turnStats(cut, [miss, d(20), miss, e]).streak[0]).toBe(0);
  });
  it('le nom change au troisième zéro', () => {
    expect(nicknameFor(0, 2)).toBeNull();
    expect(nicknameFor(0, 3)).not.toBeNull();
  });
});

describe('roi des ratés', () => {
  const round = (a: GameEvent[], b: GameEvent[], c: GameEvent[]) => [...a, e, ...b, e, ...c, e];
  it("s'élit au bout de 20 manches, pas avant", () => {
    const one = round([d(0), d(0), d(20)], [d(20)], [d(0)]);
    const nineteen = Array.from({ length: 19 }, () => one).flat();
    expect(lastElection(cut, nineteen)).toBeNull();
    const twenty = [...nineteen, ...one];
    expect(lastElection(cut, twenty)).toEqual({ round: 20, winners: [0], misses: 40 });
  });
  it('réélection aux manches 30 et 40, rien entre les deux ni après', () => {
    const one = round([d(0), d(0), d(20)], [d(20)], [d(0)]);
    const upTo = (r: number) => Array.from({ length: r }, () => one).flat();
    expect(lastElection(cut, upTo(29))?.round).toBe(20);
    expect(lastElection(cut, upTo(30))?.round).toBe(30);
    expect(lastElection(cut, upTo(39))?.round).toBe(30);
    expect(lastElection(cut, upTo(40))?.round).toBe(40);
    expect(lastElection(cut, upTo(41))?.round).toBe(40);
  });
  it('un tour passé à vide compte pour trois ratés', () => {
    const skip = Array.from({ length: 20 }, () => [e, d(0), e, d(20), e]).flat();
    expect(lastElection(cut, skip)).toEqual({ round: 20, winners: [0], misses: 60 });
  });
  it('égalité : tous les ex aequo, et personne si personne ne rate', () => {
    const tie = Array.from({ length: 20 }, () => round([d(0)], [d(0)], [d(20)])).flat();
    expect(lastElection(cut, tie)?.winners).toEqual([0, 1]);
    const clean = Array.from({ length: 20 }, () => round([d(20)], [d(19)], [d(18)])).flat();
    expect(lastElection(cut, clean)).toBeNull();
  });
});

describe('série et honte', () => {
  const miss = d(0);
  it('dernier du classement : égalité = tous les derniers', () => {
    const st = { ...compute(cut, []), scores: [0, 40, 40], winner: 0 };
    expect(lastPlaces(st, 'cut')).toEqual([1, 2]);
    expect(lastPlaces({ ...st, scores: [60, 10, 20], winner: 0 }, 'std')).toEqual([1]);
  });
  it('victoires de la série', () => {
    expect(seriesWins(3, [{ winner: 1 }, { winner: 1 }, { winner: 0 }], 2)).toEqual([1, 2, 1]);
    expect(seriesWins(2, [], -1)).toEqual([0, 0]);
  });
  it('stats : ratés, série, tours à zéro, points offerts', () => {
    const ev: GameEvent[] = [miss, miss, miss, e, d(20, 3), d(20, 1), e, e, miss, d(20), miss, e];
    const s = shameStats(cut, ev);
    expect(s.misses).toEqual([3 + 2, 0 + 0, 3]);
    expect(s.zeroTurns).toEqual([1, 0, 1]);
    expect(s.streak[0]).toBe(4);
    expect(s.given[1]).toBe(20 * 2);
  });
});

import { nicknameFor } from '../trash/nicknames.ts';

