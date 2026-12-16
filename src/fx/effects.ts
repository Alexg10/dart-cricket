/**
 * Chorégraphie : quels effets, sons et vibrations jouer pour chaque événement du jeu.
 */
import { snd } from '../audio/sfx.ts';
import type { Award, Dart, GameState } from '../game/rules.ts';
import { game } from '../state/store.ts';
import { playerColor } from '../ui/colors.ts';
import { toast } from '../ui/toast.ts';
import { $, REDUCED_MOTION, buzz, center } from '../utils.ts';
import { confetti, confettiRain, fire, fireWall, fireworks, projectile, ring, slowMo, sparks, viewport } from './particles.ts';
import { band, cine, flash, floatText, punch, rollNumber, shake, shock } from './screens.ts';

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
  const pcol = playerColor(player);

  litTargets(cell, o);

  if (m === 1) {
    snd.hit();
    ring(x0, y0, { v: 3.2, w: 3, d: 0.07, col: pcol.rgb });
    punch(1.008, 240);
    buzz(12);
  } else if (m === 2 && n !== 25) {
    snd.dbl();
    ring(x0, y0, { v: 9, w: 6, col: pcol.rgb });
    shock(x0, y0, pcol.rgb, 5);
    punch(1.018, 300);
    sparks(x0, y0, 28, { min: 3, max: 9, h: pcol.hue, L: 72 });
    floatText(x0, r.top, '×2', 'x2');
    buzz(22);
  } else if (m === 2 && n === 25) {
    snd.dbl();
    snd.whoosh();
    snd.boom(0.05);
    snd.shimmer(0.15);
    flash('rgba(120,220,255,.8)', 300);
    shake(10, 500);
    shock(x0, y0, '120,220,255', 14);
    ring(x0, y0, { v: 22, w: 10, col: '120,220,255', d: 0.025 });
    sparks(x0, y0, 60, { min: 4, max: 15, h: 200, L: 70, w: 2.6 });
    if (!bigScreenLater) cine({ big: 'BULL', sub: 'Dans le mille', tone: 't-neon', rays: true, dur: 2600 });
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
    shock(x0, y0, '255,170,60', 16);
    shock(x0, y0, pcol.rgb, 10);
    ring(x0, y0, { v: 26, w: 12, d: 0.022 });
    ring(x0, y0, { v: 16, w: 5, d: 0.03, col: pcol.rgb });
    sparks(x0, y0, 70, { dir: -Math.PI / 2, spread: 1.2, min: 6, max: 18, h: 36, L: 66, w: 2.6 });
    floatText(x0, r.top, '×3', 'x3');
    fireWall('fire', 1700, 1.7);
    if (!bigScreenLater) cine({ big: 'TRIPLE', sub: String(n), tone: 't-fire', rays: true, dim: true, dur: 2800 });
  }

  if (o.closed) setTimeout(() => closedFx(n, m, x0, y0, r, cell), m === 3 ? 160 : 60);
  if (o.dead) setTimeout(() => deadFx(n), o.closed ? 420 : 80);
  if (o.dart.gain.length) pointsFx(o, x0, y0);
  if (o.award && !o.won) setTimeout(() => awardFx(o.award!), m === 3 ? 120 : 60);
}

/** Chaque feu qui s'allume grossit, avec une petite onde et des étincelles. */
function litTargets(cell: Element, o: DartFx) {
  const feux = cell.querySelectorAll('.feu');
  for (let i = o.before; i < Math.min(3, o.after); i++) {
    const f = feux.length === 1 ? feux[0] : feux[i];
    if (!f) continue;
    const [fx, fy] = center(f);
    const closing = o.closed && i === 2;
    setTimeout(() => {
      f.classList.add('pop');
      const pc = playerColor(o.player);
      ring(fx, fy, { v: 4.5, d: 0.06, w: 4, col: closing ? '255,255,255' : pc.rgb });
      sparks(fx, fy, 12, { min: 1.5, max: 5, g: 0.15, dmin: 0.03, dmax: 0.05, h: pc.hue, L: closing ? 90 : 75, w: 1.6 });
    }, (i - o.before) * 75);
  }
}

function rowOf(n: number) {
  const row = app().querySelector(`.num[data-n="${n}"]`)!;
  const board = app().querySelector('.board')!.getBoundingClientRect();
  const [, y, rect] = center(row);
  return { y, rect, board };
}

function closedFx(n: number, m: number, x0: number, y0: number, cellRect: DOMRect, cell: Element) {
  cell.classList.add('flare');
  shock(x0, y0, '255,255,255', 6);
  snd.shimmer();
  if (m !== 3) snd.whoosh();
  const { y, rect, board } = rowOf(n);
  band({ y, h: rect.height * 1.05, big: `${numName(n)} FERMÉ`, tone: 't-green', dur: 2000 });
  confetti(x0, y0, 70, 1.1);
  ring(x0, y0, { v: 12, w: 6, col: '130,255,170' });
  sparks(x0, y0, 30, { min: 3, max: 10, h: 140, L: 70 });
  fire(board.left, y + cellRect.height / 2 - 2, board.width, 900, { rate: 5, sz: 0.7, pal: 'neon' });
}

function deadFx(n: number) {
  const { y, rect, board } = rowOf(n);
  snd.glitch();
  snd.boom();
  shake(8, 400);
  flash('rgba(255,40,40,.7)', 260, 0.6);
  band({ y, h: rect.height * 1.05, big: `${numName(n)} MORT`, small: 'Fermé pour tout le monde', tone: 't-red', dur: 2200 });
  fire(board.left, y + rect.height / 2, board.width, 1800, { rate: board.width / 18, sz: 1.1, pal: 'red' });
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
      (card as HTMLElement).style.setProperty('--hc', cut ? '255,93,115' : '255,185,56');
      void (card as HTMLElement).offsetWidth;
      card.classList.add('hit');
      shock(tx, ty, cut ? '255,93,115' : '255,185,56', 5);
      ring(tx, ty, { v: 8, w: 5, col: cut ? '255,93,115' : '255,210,80' });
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

export function turnFx(next: string, summary: string) {
  if (REDUCED_MOTION) {
    toast(summary, true);
    return;
  }
  const { H } = viewport();
  band({ y: H * 0.47, h: 118, big: `À toi, ${next}`, small: summary, tone: 't-neon', dur: 1900 });
  snd.whoosh();
  snd.power(0.05);
}

export function startFx(first: string) {
  const { H } = viewport();
  band({ y: H * 0.47, h: 118, big: 'GAME ON', small: `${first} commence`, tone: 't-fire', dur: 2000 });
  snd.riser();
  snd.boom(0.3);
  fireWall('fire', 1100, 1.3);
}
