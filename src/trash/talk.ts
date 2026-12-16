/**
 * Trash talk : choisit une réplique, l'affiche dans une bulle collée à la carte du joueur
 * qui parle et lance les vacheries manuelles.
 */
import { snd } from '../audio/sfx.ts';
import { confetti, projectile, ring, slowMo, sparks } from '../fx/particles.ts';
import { cine, flash, shake } from '../fx/screens.ts';
import { game, setup } from '../state/store.ts';
import { $, REDUCED_MOTION, buzz, center, esc } from '../utils.ts';
import { DRINKS, pickDrink, type DrinkKind } from './drinks.ts';
import { LINES, TAUNTS, type Kind, type Taunt } from './lines.ts';

export interface Ctx {
  /** Joueur qui parle */
  from: number;
  /** Joueur visé */
  to: number;
  pts?: number;
  n?: number;
  /** Remplace le nom du joueur visé (ex-aequo : « Léa & Marc ») */
  oName?: string;
}

const recent: string[] = [];
let bubbleTimer: number | undefined;

const names = () => game.cfg?.players ?? [];

/** Un autre joueur au hasard (ou le même s'il est seul). */
export function otherThan(p: number): number {
  const n = names().length;
  if (n < 2) return p;
  const q = Math.floor(Math.random() * (n - 1));
  return q >= p ? q + 1 : q;
}

function fill(line: string, c: Ctx) {
  const ns = names();
  return line
    .replaceAll('{p}', ns[c.from] ?? '')
    .replaceAll('{o}', c.oName ?? ns[c.to] ?? '')
    .replaceAll('{pts}', String(c.pts ?? ''))
    .replaceAll('{n}', c.n === 25 ? 'bull' : String(c.n ?? ''));
}

/** Tire une réplique du bon niveau, sans répéter les dernières. */
function choose(soft: string[], hard: string[]): string {
  const pool = setup.trash >= 2 ? [...soft, ...hard, ...hard] : soft;
  let line = pool[Math.floor(Math.random() * pool.length)];
  for (let i = 0; i < 6 && recent.includes(line); i++) line = pool[Math.floor(Math.random() * pool.length)];
  recent.push(line);
  if (recent.length > 14) recent.shift();
  return line;
}

/** Une seule bulle « au hasard » par tour : les points arrivent souvent d'un coup. */
let spokeThisTurn = false;
export const newTurn = () => {
  spokeThisTurn = false;
};

/**
 * Réplique automatique liée à un événement du jeu.
 * Avec `sure`, elle est dite à coup sûr, même si une bulle a déjà été dite ce tour-ci.
 */
export function talk(kind: Kind, c: Ctx, chance = 1, delay = 0, sure = false) {
  if (setup.trash === 0 || !game.cfg) return;
  if (!sure && (spokeThisTurn || Math.random() > chance)) return;
  spokeThisTurn = true;
  const { soft, hard } = LINES[kind];
  const text = fill(choose(soft, hard), c);
  setTimeout(() => say(c.from, text, kind.startsWith('zero') ? 'roast' : 'brag'), delay);
}

/** Affiche une bulle près de la carte du joueur `from`. */
export function say(from: number, text: string, tone: 'brag' | 'roast' = 'brag') {
  const layer = $('#talk');
  const card = $('#app').querySelector(`.pcard[data-p="${from}"]`);
  const el = document.createElement('div');
  el.className = `bubble ${tone}`;
  const who = names()[from] ?? '';
  el.innerHTML = `<b>${esc(who)}</b>${esc(text)}`;
  layer.querySelectorAll('.bubble').forEach((b) => b.remove());
  layer.append(el);
  const vw = innerWidth;
  const w = Math.min(vw * 0.86, 330);
  el.style.width = `${w}px`;
  let x = vw / 2;
  let y = innerHeight * 0.18;
  if (card) {
    const [cx, , r] = center(card);
    x = cx;
    y = r.bottom + 10;
  }
  const left = Math.max(w / 2 + 8, Math.min(vw - w / 2 - 8, x));
  el.style.left = `${left}px`;
  el.style.top = `${y}px`;
  el.style.setProperty('--tail', `${x - left}px`);
  clearTimeout(bubbleTimer);
  bubbleTimer = window.setTimeout(() => el.remove(), 3400);
  if (!REDUCED_MOTION) buzz(15);
}

export const taunts = TAUNTS;

/** Son moqueur qui accompagne chaque projectile. */
const TAUNT_SOUND: Record<string, (d?: number) => void> = {
  tomato: (d) => snd.laugh(d),
  poop: (d) => snd.fart(d),
  clown: (d) => snd.laugh(d),
  skull: (d) => snd.trombone(d),
  cry: (d) => snd.boo(d),
  chicken: (d) => snd.chicken(d),
};

/** Vacheries manuelles : un emoji vole d'une carte à l'autre et s'écrase. */
export function roast(from: number, to: number, taunt: Taunt | null, custom = '') {
  const app = $('#app');
  const a = app.querySelector(`.pcard[data-p="${from}"]`);
  const b = app.querySelector<HTMLElement>(`.pcard[data-p="${to}"]`);
  const ctx: Ctx = { from, to };
  const text = custom ? custom : fill(choose(taunt!.soft, taunt!.hard), ctx);
  const emoji = taunt?.emoji ?? '💥';
  if (!a || !b) {
    say(from, text, 'roast');
    return;
  }
  const [x0, y0] = center(a);
  const [x1, y1] = center(b);
  snd.whoosh();
  const impact = () => {
    b.classList.remove('roasted');
    void b.offsetWidth;
    b.classList.add('roasted');
    snd.thud();
    snd.glitch(0.02);
    snd.pop(0.04);
    TAUNT_SOUND[taunt?.key ?? '']?.(0.12);
    buzz([30, 30, 90]);
    flash('rgba(255,50,40,.8)', 280, 0.6);
    shake(16, 650);
    slowMo(260);
    ring(x1, y1, { v: 16, w: 9, col: '255,80,60', d: 0.03 });
    sparks(x1, y1, 50, { min: 4, max: 14, h: 8, L: 60, w: 2.4 });
    confetti(x1, y1, 36, 1);
    splat(x1, y1, emoji);
    cine({ big: taunt?.big ?? 'BOOM', sub: names()[to], tone: taunt?.tone ?? 't-red', dim: true, dur: 1700 });
    setTimeout(() => say(from, text, 'roast'), 450);
  };
  if (REDUCED_MOTION) {
    impact();
    return;
  }
  projectile(x0, y0, x1, y1, emoji, false, impact);
}

/** Gros emoji qui s'écrase sur la carte visée, puis éclabousse. */
function splat(x: number, y: number, emoji: string) {
  if (REDUCED_MOTION) return;
  const layer = $('#talk');
  for (let i = 0; i < 7; i++) {
    const el = document.createElement('div');
    el.className = 'splat';
    el.textContent = emoji;
    const ang = (Math.PI * 2 * i) / 7 + Math.random();
    const dist = i === 0 ? 0 : 50 + Math.random() * 90;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.setProperty('--dx', `${Math.cos(ang) * dist}px`);
    el.style.setProperty('--dy', `${Math.sin(ang) * dist - 20}px`);
    el.style.setProperty('--s', i === 0 ? '3.4' : String(0.7 + Math.random() * 1.2));
    layer.append(el);
    setTimeout(() => el.remove(), 1500);
  }
}

/** Pluie d'emoji qui tombent de tout l'écran. */
export function emojiRain(emojis: string[], n = 40) {
  if (REDUCED_MOTION) return;
  const layer = $('#talk');
  for (let i = 0; i < n; i++) {
    const el = document.createElement('div');
    el.className = 'rain';
    el.textContent = emojis[i % emojis.length];
    el.style.left = `${Math.random() * 100}%`;
    el.style.fontSize = `${1.6 + Math.random() * 2}rem`;
    el.style.animationDuration = `${1.8 + Math.random() * 1.6}s`;
    el.style.animationDelay = `${Math.random() * 1.2}s`;
    el.style.setProperty('--rot', `${Math.round(Math.random() * 720 - 360)}deg`);
    layer.append(el);
    setTimeout(() => el.remove(), 4800);
  }
}

/** Message « à boire » en gros au milieu de l'écran, de temps en temps (sans bloquer le jeu). */
export function drink(who: number | string, kind: DrinkKind, delay = 0, chance = 1) {
  if (!setup.drinks || !game.cfg || Math.random() > chance) return;
  const name = typeof who === 'number' ? names()[who] : who;
  const text = pickDrink(kind);
  const { emoji, label } = DRINKS[kind];
  setTimeout(() => {
    const layer = $('#talk');
    layer.querySelectorAll('.drink').forEach((d) => d.remove());
    const el = document.createElement('div');
    el.className = 'drink';
    el.innerHTML = `<small>${emoji} ${label} ${emoji}</small><b>${esc(name)}</b><span>${esc(text)}</span>`;
    layer.append(el);
    snd.shimmer();
    buzz([80, 40, 80]);
    setTimeout(() => el.remove(), 6500);
  }, delay);
}
