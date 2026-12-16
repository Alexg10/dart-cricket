/** Hall of Shame : stats humiliantes de la partie, pour l'écran de fin. */
import { lastPlaces, shameStats, type Config, type GameEvent, type GameState } from '../game/rules.ts';

export interface ShameRow {
  emoji: string;
  title: string;
  who: string;
  detail: string;
}

const LAST_TITLES = ['Le Clown de la soirée', 'La Honte de la famille', 'Le Tocard Suprême', 'Le Manchot d\'Or', 'Le Roi du Mur'];

const top = (values: number[]) => {
  const max = Math.max(...values);
  return { max, idx: max > 0 ? values.flatMap((v, i) => (v === max ? [i] : [])) : [] };
};

export function shameRows(cfg: Config, events: GameEvent[], st: GameState): ShameRow[] {
  const stats = shameStats(cfg, events);
  const names = (idx: number[]) => idx.map((i) => cfg.players[i]).join(' & ');
  const rows: ShameRow[] = [];
  const add = (emoji: string, title: string, v: { max: number; idx: number[] }, detail: (n: number) => string, min = 1) => {
    if (v.idx.length && v.max >= min) rows.push({ emoji, title, who: names(v.idx), detail: detail(v.max) });
  };
  add('💩', 'Roi des ratés', top(stats.misses), (n) => `${n} fléchettes dans le décor`);
  add('🧱', 'Pire série', top(stats.streak), (n) => `${n} ratés d'affilée`, 2);
  add('🕳️', 'Tours à zéro', top(stats.zeroTurns), (n) => `${n} tour${n > 1 ? 's' : ''} pour rien`);
  if (cfg.mode === 'cut') add('🎁', 'Le plus généreux', top(stats.given), (n) => `${n} points offerts aux autres`);
  const last = lastPlaces(st, cfg.mode);
  if (last.length) {
    rows.push({ emoji: '🤡', title: LAST_TITLES[Math.floor(Math.random() * LAST_TITLES.length)], who: names(last), detail: 'Dernier du classement' });
  }
  return rows;
}
