import { compute, lastPlaces, type Config, type GameEvent, type GameState, type Mode } from '../game/rules.ts';

export interface Setup {
  count: number;
  names: string[];
  mode: Mode;
  sound: boolean;
  /** 0 = coupé, 1 = chambrage, 2 = sans filtre (insultes) */
  trash: 0 | 1 | 2;
  /** Messages « tournée / shot » de temps en temps */
  drinks: boolean;
}

export interface Game {
  cfg: Config | null;
  events: GameEvent[];
  redo: GameEvent[];
  view?: 'setup' | 'game';
  /** Parties terminées de la série en cours (revanches enchaînées) */
  history: { winner: number; last: number[] }[];
  /** Joueurs chambrés au lancement de la revanche : clown jusqu'à la fin de leur premier tour */
  handicap: number[];
}

export interface Rematch {
  winner: number;
  last: number[];
}

const KEY = 'cricket-arcade-v3';

export const game: Game = { cfg: null, events: [], redo: [], history: [], handicap: [] };
export const setup: Setup = { count: 3, names: ['', '', '', '', '', ''], mode: 'cut', sound: false, trash: 1, drinks: false };

export function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (saved?.S) Object.assign(game, saved.S);
    if (saved?.setup) Object.assign(setup, saved.setup);
  } catch {
    /* stockage indisponible : on démarre à vide */
  }
  if (game.cfg && !game.view && game.events.length === 0) game.view = 'game';
}

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ S: game, setup }));
  } catch {
    /* navigation privée ou stockage plein */
  }
}

export const state = (): GameState => compute(game.cfg!, game.events);
export const inGame = () => !!game.cfg && game.view !== 'setup';

export function push(ev: GameEvent) {
  game.events.push(ev);
  game.redo = [];
  save();
}

export function undo() {
  const ev = game.events.pop();
  if (ev) game.redo.push(ev);
  save();
}

export function redo() {
  const ev = game.redo.pop();
  if (ev) game.events.push(ev);
  save();
}

export function startGame(players: string[], mode: Mode) {
  game.cfg = { players, mode };
  game.events = [];
  game.redo = [];
  game.history = [];
  game.handicap = [];
  game.view = 'game';
  save();
}

/**
 * Relance avec les mêmes joueurs. Si la partie était finie, elle entre dans la série
 * et on renvoie qui a gagné et qui finit dernier (pour chambrer avant le lancement).
 */
export function restart(): Rematch | null {
  let re: Rematch | null = null;
  const st = game.cfg && game.events.length ? state() : null;
  if (game.cfg && st && st.winner >= 0) {
    re = { winner: st.winner, last: lastPlaces(st, game.cfg.mode) };
    game.history.push(re);
  }
  game.handicap = re?.last ?? [];
  game.events = [];
  game.redo = [];
  game.view = 'game';
  save();
  return re;
}

export const playerNames = () =>
  Array.from({ length: setup.count }, (_, i) => setup.names[i]?.trim() || `Joueur ${i + 1}`);
