/**
 * Chorégraphie : quels effets, sons et vibrations jouer pour chaque événement du jeu.
 */
import { snd } from '../audio/sfx.ts';
import { ranking, type Award, type Election, type Dart, type GameState } from '../game/rules.ts';
import { game, type Rematch } from '../state/store.ts';
import { zeroEmoji } from '../trash/nicknames.ts';
import { drink, emojiRain, newTurn, otherThan, talk } from '../trash/talk.ts';
import type { Kind } from '../trash/lines.ts';
import { toast } from '../ui/toast.ts';
import { $, REDUCED_MOTION, buzz, center } from '../utils.ts';
import { confetti, confettiRain, fire, fireWall, fireworks, projectile, ring, slowMo, sparks, viewport } from './particles.ts';
import { band, cine, flash, floatText, rollNumber, shake } from './screens.ts';

export interface DartFx {
  n: number;
  m: number;
  player: number;
  dart: Dart;
  before: number;
  after: number;
  closed: boolean;
  dead: boolean;
  award: Award | null;
  won: boolean;
  /** Premier bull touché de la partie, par n'importe qui */
  firstBull: boolean;
  oldScores: number[];
  newScores: number[];
}

const app = () => $('#app');
const numName = (n: number) => (n === 25 ? 'BULL' : String(n));

export function dartFx(o: DartFx) {
  const { n, m, player } = o;
  const cell = app().querySelector(`.cell[data-p="${player}"][data-n="${n}"]`);
  if (n === 0 || !cell) {
    snd.miss();
    buzz(10);
    return;
  }
  const { W, H } = viewport();
  const [x0, y0, r] = center(cell);
  const bigScreenLater = !!o.award || o.won;

  litTargets(cell, o);
  if (o.firstBull) firstBullFx(o, x0, y0);

  if (m === 1) {
    snd.hit();
    buzz(12);
  } else if (m === 2 && n !== 25) {
    snd.dbl();
    ring(x0, y0, { v: 9, w: 6, col: '168,240,255' });
    sparks(x0, y0, 28, { min: 3, max: 9, h: 195, L: 72 });
    floatText(x0, r.top, '×2', 'x2');
    buzz(22);
  } else if (m === 2 && n === 25) {
    snd.dbl();
    snd.whoosh();
    snd.boom(0.05);
    snd.shimmer(0.15);
    flash('rgba(120,220,255,.8)', 300);
    shake(10, 500);
    ring(x0, y0, { v: 22, w: 10, col: '120,220,255', d: 0.025 });
    sparks(x0, y0, 60, { min: 4, max: 15, h: 200, L: 70, w: 2.6 });
    if (!bigScreenLater && !o.firstBull) cine({ big: 'BULL', sub: 'Dans le mille', tone: 't-neon', rays: true, dur: 2600 });
    fire(0, H + 8, W, 1200, { rate: W / 22, sz: 1.4, pal: 'neon' });
    buzz([30, 30, 70]);
  }

  if (m === 3) {
    slowMo(320);
    flash('rgba(255,170,60,.9)', 320);
    shake(15, 650);
    snd.whoosh();
    snd.boom(0.06);
    snd.crackle(0.1, 18);
    snd.shimmer(0.3);
    buzz([40, 40, 110]);
    ring(x0, y0, { v: 26, w: 12, d: 0.022 });
    ring(x0, y0, { v: 16, w: 5, d: 0.03, col: '255,170,60' });
    sparks(x0, y0, 70, { dir: -Math.PI / 2, spread: 1.2, min: 6, max: 18, h: 36, L: 66, w: 2.6 });
    floatText(x0, r.top, '×3', 'x3');
    fireWall('fire', 1700, 1.7);
    if (!bigScreenLater) cine({ big: 'TRIPLE', sub: String(n), tone: 't-fire', rays: true, dim: true, dur: 2800 });
  }

  if (o.closed) setTimeout(() => closedFx(n, m, x0, y0, r), m === 3 ? 160 : 60);
  if (o.dead) setTimeout(() => deadFx(n, !bigScreenLater), o.closed ? 420 : 80);
  if (o.dart.gain.length) pointsFx(o, x0, y0);
  if (o.award && !o.won) setTimeout(() => awardFx(o.award!), m === 3 ? 120 : 60);
  // Un beau tour mérite un shot (de temps en temps).
  if (o.award && !o.won) drink(o.player, 'shot', 2800, 0.5);
}

/** Chaque feu qui s'allume grossit, avec une petite onde et des étincelles. */
function litTargets(cell: Element, o: DartFx) {
  const feux = cell.querySelectorAll('.feu');
  for (let i = o.before; i < Math.min(3, o.after); i++) {
    const f = feux[i];
    if (!f) continue;
    const [fx, fy] = center(f);
    const closing = o.closed && i === 2;
    setTimeout(() => {
      f.classList.add('pop');
      ring(fx, fy, { v: 4.5, d: 0.06, w: 4, col: closing ? '130,255,170' : '168,240,255' });
      sparks(fx, fy, 12, { min: 1.5, max: 5, g: 0.15, dmin: 0.03, dmax: 0.05, h: closing ? 140 : 192, L: 75, w: 1.6 });
    }, (i - o.before) * 75);
  }
}

function rowOf(n: number) {
  const row = app().querySelector(`.num[data-n="${n}"]`)!;
  const board = app().querySelector('.board')!.getBoundingClientRect();
  const [, y, rect] = center(row);
  return { y, rect, board };
}

function closedFx(n: number, m: number, x0: number, y0: number, cellRect: DOMRect) {
  snd.shimmer();
  if (m !== 3) snd.whoosh();
  const { y, rect, board } = rowOf(n);
  band({ y, h: rect.height * 1.05, big: `${numName(n)} FERMÉ`, tone: 't-green', dur: 2000 });
  confetti(x0, y0, 70, 1.1);
  ring(x0, y0, { v: 12, w: 6, col: '130,255,170' });
  sparks(x0, y0, 30, { min: 3, max: 10, h: 140, L: 70 });
  fire(board.left, y + cellRect.height / 2 - 2, board.width, 900, { rate: 5, sz: 0.7, pal: 'neon' });
}

function deadFx(n: number, big: boolean) {
  const { W, H } = viewport();
  snd.glitch();
  snd.boom(0.05);
  snd.riser();
  slowMo(380);
  shake(18, 800);
  flash('rgba(255,40,40,.85)', 380, 0.75);
  if (big) cine({ big: `${numName(n)} MORT`, sub: 'Fermé pour tout le monde', tone: 't-red', rays: true, dim: true, dur: 3000 });
  else {
    // Une récompense ou une victoire occupe déjà l'écran : on garde juste le bandeau sur la ligne.
    const { y, rect } = rowOf(n);
    band({ y, h: rect.height * 1.05, big: `${numName(n)} MORT`, small: 'Fermé pour tout le monde', tone: 't-red', dur: 2400 });
  }
  fireWall('red', 1800, 1.8);
  confetti(W / 2, H * 0.5, 60, 1.2);
  buzz([50, 40, 50, 40, 150]);
}

/** Premier bull de la partie : même démesure que l'élection du roi des ratés. */
function firstBullFx(o: DartFx, x0: number, y0: number) {
  const { W, H } = viewport();
  const name = game.cfg!.players[o.player];
  slowMo(420);
  flash('rgba(255,225,140,.95)', 420, 0.85);
  shake(20, 900);
  ring(x0, y0, { v: 28, w: 12, d: 0.02, col: '255,210,80' });
  sparks(x0, y0, 80, { min: 5, max: 16, h: 42, L: 68, w: 2.6 });
  if (!o.award && !o.won) cine({ big: 'PREMIER BULL', sub: `🎯 ${name} ouvre le bal 🎯`, tone: 't-gold', rays: true, dim: true, dur: 4200 });
  fireWall('gold', 2400, 1.9);
  fireworks(7, 380);
  setTimeout(() => confetti(W / 2, H * 0.48, 140, 1.5), 200);
  emojiRain(['🎯', '🔥', '⭐'], 40);
  snd.riser();
  snd.boom(0.3);
  snd.fanfare(0.45);
  snd.applause(0.6, 3);
  buzz([60, 40, 60, 40, 200]);
}

/** Les points partent de la case vers la carte de chaque joueur touché. */
function pointsFx(o: DartFx, x0: number, y0: number) {
  const cut = game.cfg?.mode === 'cut';
  o.dart.gain.forEach(([q, pts], i) => {
    const card = app().querySelector(`.pcard[data-p="${q}"]`);
    if (!card) return;
    const score = card.querySelector('.ps');
    if (score) score.textContent = String(o.oldScores[q]);
    const [tx, ty] = center(card);
    projectile(x0, y0, tx, ty, `+${pts}`, !cut, () => {
      card.classList.remove('hit');
      void (card as HTMLElement).offsetWidth;
      card.classList.add('hit');
      ring(tx, ty, { v: 8, w: 5, col: cut ? '255,80,60' : '255,210,80' });
      sparks(tx, ty, 26, { min: 2, max: 8, h: cut ? 6 : 42, L: 60 });
      snd.thud();
      rollNumber(score, o.oldScores[q], o.newScores[q]);
      buzz(25);
    }, 180 + i * 110);
  });
  if (REDUCED_MOTION) {
    const names = o.dart.gain.map(([q]) => game.cfg!.players[q]).join(', ');
    toast(cut ? `+${o.dart.gain[0][1]} pour ${names}` : `+${o.dart.gain[0][1]}`);
  }
}

export function awardFx([title, sub]: Award) {
  const { W, H } = viewport();
  slowMo(420);
  flash('rgba(255,225,140,.95)', 360);
  shake(18, 800);
  cine({ big: title, sub, tone: 't-gold', rays: true, dim: true, dur: 3500 });
  fireWall('gold', 2300, 1.9);
  fireworks(6, 420);
  setTimeout(() => confetti(W / 2, H * 0.48, 130, 1.5), 180);
  snd.riser();
  snd.boom(0.32);
  snd.fanfare(0.45);
  snd.applause(0.5, 2.8);
  buzz([60, 40, 60, 40, 180]);
}

/** Joue l'écran de victoire et renvoie le délai avant d'afficher le classement. */
export function winFx(st: GameState): number {
  if (REDUCED_MOTION) return 0;
  const name = game.cfg!.players[st.winner];
  const last = ranking(st, game.cfg!.mode).at(-1)!;
  talk('win', { from: st.winner, to: last === st.winner ? otherThan(st.winner) : last }, 1, 1800, true);
  setTimeout(() => {
    flash('#fff', 420, 0.9);
    shake(20, 900);
    slowMo(450);
    cine({ big: 'VICTOIRE', sub: name, tone: 't-gold', rays: true, dim: true, dur: 4000 });
    fireWall('gold', 3000, 2);
    fireworks(12, 320);
    confettiRain(200);
    snd.riser();
    snd.boom(0.3);
    snd.fanfare(0.4);
    snd.applause(0.5, 4);
    buzz([80, 50, 80, 50, 250]);
  }, 150);
  return 4200;
}

/**
 * Changement de joueur. C'est le seul moment où l'on chambre : un tour à zéro donne 🤡, puis 💩,
 * puis 💀 (et le nom change). Un tour avec au moins une touche ne déclenche rien.
 */
function zeroFx(who: number, streak: number) {
  const level = Math.min(streak, 3);
  const card = app().querySelector(`.pcard[data-p="${who}"]`);
  if (card) {
    const [x, y] = center(card);
    floatText(x, y + 24, zeroEmoji(streak), 'slam');
  }
  if (level === 1) snd.laugh();
  else if (level === 2) snd.fart();
  else {
    snd.trombone();
    shake(12, 500);
    flash('rgba(255,40,40,.5)', 300, 0.5);
    drink(who, 'pay', 2600, 0.5);
  }
  talk(`zero${level}` as Kind, { from: otherThan(who), to: who }, level === 1 ? 0.6 : 1, 400, level >= 3);
}

export function turnFx(next: string, summary: string, prev?: { who: number; streak: number }) {
  if (prev && prev.streak > 0) zeroFx(prev.who, prev.streak);
  if (REDUCED_MOTION) {
    toast(summary, true);
    return;
  }
  const { H } = viewport();
  band({ y: H * 0.47, h: 118, big: `À toi, ${next}`, small: summary, tone: 't-neon', dur: 1900 });
  snd.whoosh();
  snd.power(0.05);
}

export function startFx(first: string, re?: Rematch) {
  newTurn();
  const ns = game.cfg!.players;
  if (re?.last.length) {
    const oName = re.last.map((i) => ns[i]).join(' & ');
    talk('rematch', { from: re.winner, to: re.last[0], oName }, 1, 1300, true);
    snd.laugh(0.3);
  } else talk('start', { from: 0, to: otherThan(0) }, 1, 1300, true);
  const { H } = viewport();
  band({ y: H * 0.47, h: 118, big: re ? 'REVANCHE' : 'GAME ON', small: `${first} commence`, tone: re ? 't-red' : 't-fire', dur: 2000 });
  snd.riser();
  snd.boom(0.3);
  fireWall('fire', 1100, 1.3);
}

/** Élection du roi des ratés : gros titre, pluie de 💩 et bulle moqueuse. */
export function electionFx(el: Election) {
  const ns = game.cfg!.players;
  const names = el.winners.map((i) => ns[i]).join(' & ');
  slowMo(400);
  flash('rgba(120,70,20,.9)', 400, 0.8);
  shake(18, 800);
  cine({ big: 'ROI DES RATÉS', sub: `👑 ${names} · ${el.misses} ratés 💩`, tone: 't-red', rays: true, dim: true, dur: 4200 });
  emojiRain(['💩', '🤡', '👑'], 48);
  snd.riser();
  snd.boom(0.3);
  snd.glitch(0.3);
  snd.applause(0.6, 3);
  snd.laugh(1);
  buzz([60, 40, 60, 40, 200]);
  drink(el.winners.length > 1 ? names : el.winners[0], 'pay', 4400);
  const to = el.winners[0];
  talk('king', { from: otherThan(to), to, pts: el.misses }, 1, 1600, true);
}
