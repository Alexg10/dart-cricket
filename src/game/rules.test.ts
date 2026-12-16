import { describe, expect, it } from 'vitest';
import { award, compute, type Config, type GameEvent, totalMarks, turnSummary } from './rules.ts';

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
