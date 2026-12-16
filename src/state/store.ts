import { compute, type Config, type GameEvent, type GameState, type Mode } from '../game/rules.ts';

export interface Setup {
  count: number;
  names: string[];
  mode: Mode;
  sound: boolean;
}

export interface Game {
  cfg: Config | null;
  events: GameEvent[];
  redo: GameEvent[];
  view?: 'setup' | 'game';
}

const KEY = 'cricket-arcade-v3';

export const game: Game = { cfg: null, events: [], redo: [] };
export const setup: Setup = { count: 3, names: ['', '', '', '', '', ''], mode: 'cut', sound: true };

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
  game.view = 'game';
  save();
}

export function restart() {
  game.events = [];
  game.redo = [];
  game.view = 'game';
  save();
}

export const playerNames = () =>
  Array.from({ length: setup.count }, (_, i) => setup.names[i]?.trim() || `Joueur ${i + 1}`);
