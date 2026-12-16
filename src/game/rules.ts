/**
 * Règles du cricket aux fléchettes — logique pure, sans DOM.
 * L'état d'une partie est toujours recalculé à partir de la liste des événements,
 * ce qui rend l'annulation / le rétablissement triviaux.
 */

export const NUMS = [20, 19, 18, 17, 16, 15, 25] as const;

export type Mode = 'cut' | 'std';

export interface Config {
  players: string[];
  mode: Mode;
}

/** Une fléchette (n = 0 pour un raté, m = multiplicateur) ou une fin de tour. */
export type GameEvent = { t: 'd'; n: number; m: number } | { t: 'e' };

export interface Dart {
  n: number;
  m: number;
  /** Points distribués par cette fléchette : [joueur, points]. */
  gain: [number, number][];
  /** Marques servant à fermer le numéro. */
  mk: number;
  /** Marques en plus qui ont rapporté des points. */
  sc: number;
}

export type Marks = Record<number, number>;

export interface GameState {
  marks: Marks[];
  scores: number[];
  cur: number;
  round: number;
  darts: Dart[];
  winner: number;
  N: number;
}

export function compute(cfg: Config, events: GameEvent[]): GameState {
  const N = cfg.players.length;
  const marks: Marks[] = cfg.players.map(() => Object.fromEntries(NUMS.map((n) => [n, 0])));
  const scores: number[] = Array(N).fill(0);
  let cur = 0;
  let round = 1;
  let darts: Dart[] = [];
  let winner = -1;

  for (const ev of events) {
    if (winner >= 0) break;
    if (ev.t === 'e') {
      darts = [];
      cur = (cur + 1) % N;
      if (cur === 0) round++;
      continue;
    }
    if (darts.length >= 3) continue;

    const d: Dart = { n: ev.n, m: ev.m, gain: [], mk: 0, sc: 0 };
    if (ev.n > 0) {
      const applied = Math.min(ev.m, 3 - marks[cur][ev.n]);
      marks[cur][ev.n] += applied;
      d.mk = applied;
      const extra = ev.m - applied;
      if (extra > 0) {
        const pts = extra * ev.n;
        const open = [...Array(N).keys()].filter((q) => q !== cur && marks[q][ev.n] < 3);
        if (open.length) {
          d.sc = extra;
          if (cfg.mode === 'cut') {
            for (const q of open) {
              scores[q] += pts;
              d.gain.push([q, pts]);
            }
          } else {
            scores[cur] += pts;
            d.gain.push([cur, pts]);
          }
        }
      }
    }
    darts.push(d);
    winner = checkWin(marks, scores, cfg.mode);
  }
  return { marks, scores, cur, round, darts, winner, N };
}

/** Gagne : tout fermé et score le plus bas (cut-throat) ou le plus haut (classique), égalité comprise. */
export function checkWin(marks: Marks[], scores: number[], mode: Mode): number {
  for (let p = 0; p < scores.length; p++) {
    if (!NUMS.every((n) => marks[p][n] >= 3)) continue;
    const others = scores.filter((_, i) => i !== p);
    const ok = mode === 'cut' ? others.every((s) => scores[p] <= s) : others.every((s) => scores[p] >= s);
    if (ok) return p;
  }
  return -1;
}

export const isDead = (marks: Marks[], n: number) => marks.every((m) => m[n] >= 3);

/** Marques utiles du tour (fermeture + marques qui ont rapporté des points). */
export const totalMarks = (ds: Dart[]) => ds.reduce((a, d) => a + d.mk + d.sc, 0);

export type Award = [title: string, sub: string];

const MARK_LABELS: Record<number, string> = {
  5: 'Belle volée',
  6: 'Superbe tour',
  7: 'Énorme',
  8: 'Monstrueux',
  9: 'Le maximum !',
};

/** Récompense de fin de tour, comme sur les cibles électroniques. */
export function award(ds: Dart[]): Award | null {
  if (ds.length < 3) return null;
  if (ds.every((d) => d.n === 25)) return ['HAT TRICK', '3 bulls dans le tour'];
  const triples = ds.filter((d) => d.m === 3 && d.n > 0);
  if (triples.length === 3) {
    if (triples.every((d) => d.n === triples[0].n)) return ['THREE IN A BED', `3 triples ${triples[0].n}`];
    if (new Set(triples.map((d) => d.n)).size === 3) return ['WHITE HORSE', '3 triples différents'];
  }
  const mk = totalMarks(ds);
  if (mk >= 5) return [`${mk} MARKS`, MARK_LABELS[mk] ?? ''];
  return null;
}

export const label = (d: { n: number; m: number }) =>
  d.n === 0 ? 'Raté' : d.n === 25 ? (d.m === 2 ? 'Bull' : '25') : (d.m === 3 ? 'T' : d.m === 2 ? 'D' : '') + d.n;

/** Résumé d'un tour, ex. « Léa : 2 marques, +40 aux autres ». */
export function turnSummary(name: string, darts: Dart[], mode: Mode): string {
  const mk = totalMarks(darts);
  const pts = darts.reduce((x, d) => x + (d.gain[0]?.[1] ?? 0), 0);
  if (!mk && !pts) return `${name} : rien`;
  const parts: string[] = [];
  if (mk) parts.push(`${mk} marque${mk > 1 ? 's' : ''}`);
  if (pts) parts.push(mode === 'cut' ? `+${pts} aux autres` : `+${pts} pts`);
  return `${name} : ${parts.join(', ')}`;
}

/** Classement final : vainqueur d'abord, puis par score. */
export function ranking(st: GameState, mode: Mode): number[] {
  const { scores, winner } = st;
  return [...scores.keys()].sort((a, b) =>
    a === winner ? -1 : b === winner ? 1 : mode === 'cut' ? scores[a] - scores[b] : scores[b] - scores[a],
  );
}
