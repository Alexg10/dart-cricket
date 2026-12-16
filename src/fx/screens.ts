/**
 * Écrans cinématiques en HTML/CSS par-dessus le jeu : titre qui claque lettre par lettre,
 * ondes de choc, bandeaux de ligne, flash, tremblement, textes flottants.
 * Les styles sont dans styles/fx.css.
 */
import { REDUCED_MOTION, esc, rnd } from '../utils.ts';
import { viewport } from './particles.ts';

export type Tone = 't-fire' | 't-gold' | 't-neon' | 't-red' | 't-green';

let app: HTMLElement;
let stage: HTMLElement;
let bands: HTMLElement;
let flashEl: HTMLElement;

export function initScreens(els: { app: HTMLElement; stage: HTMLElement; bands: HTMLElement; flash: HTMLElement }) {
  ({ app, stage, bands, flash: flashEl } = els);
}

export function flash(color = '#fff', ms = 260, opacity = 0.85) {
  if (REDUCED_MOTION) return;
  flashEl.style.background = color;
  flashEl.animate([{ opacity }, { opacity: 0 }], { duration: ms, easing: 'ease-out' });
}

/** Tremblement + léger zoom de tout l'écran, qui s'amortit. */
export function shake(power = 10, ms = 500) {
  if (REDUCED_MOTION) return;
  const frames: Keyframe[] = [];
  for (let i = 0; i <= 12; i++) {
    const f = 1 - i / 12;
    frames.push({ transform: i === 12 ? 'none' : `translate(${rnd(-power, power) * f}px,${rnd(-power, power) * f}px) scale(${1 + 0.035 * f})` });
  }
  app.animate(frames, { duration: ms, easing: 'linear' });
}

/** Coup de zoom sec, sans tremblement : pour les petits impacts. */
export function punch(scale = 1.03, ms = 360) {
  if (REDUCED_MOTION) return;
  app.animate([{ transform: `scale(${scale})` }, { transform: 'scale(1)' }], { duration: ms, easing: 'cubic-bezier(.16,1,.3,1)' });
}

/** Onde de choc qui s'élargit depuis un point de l'écran. `rgb` = « r,g,b ». */
export function shock(x: number, y: number, rgb: string, scale = 8) {
  if (REDUCED_MOTION) return;
  const el = document.createElement('i');
  el.className = 'shock';
  el.style.cssText = `--x:${x}px;--y:${y}px;--c:${rgb};--s:${scale}`;
  bands.append(el);
  setTimeout(() => el.remove(), 900);
}

export interface CineOpts {
  big: string;
  sub?: string;
  tone?: Tone;
  dim?: boolean;
  rays?: boolean;
  dur?: number;
}

/** Grand écran plein centre (TRIPLE, VICTOIRE…). Un nouvel écran remplace le précédent. */
export function cine(o: CineOpts) {
  if (REDUCED_MOTION) return;
  const { W } = viewport();
  const dur = o.dur ?? 1600;
  const words = o.big.split(' ').filter(Boolean);
  const total = words.join('').length;
  const longest = Math.max(...words.map((w) => w.length));
  const maxW = Math.min(W, 600) * 0.9;
  // Le titre tient sur une ligne s'il reste lisible, sinon un mot par ligne.
  const oneLine = maxW / (total * 0.9 + (words.length - 1) * 0.4);
  const fs = Math.min(112, oneLine >= 54 ? oneLine : maxW / (longest * 0.9));
  let i = 0;
  const title = words.map((w) => `<span class="w">${[...w].map((c) => `<span class="ch" style="--i:${i++}">${esc(c)}</span>`).join('')}</span>`).join('');

  const el = document.createElement('div');
  el.className = `cine ${o.tone ?? 't-fire'}`;
  el.style.setProperty('--dur', `${dur}ms`);
  el.innerHTML = `${o.dim ? '<i class="dim"></i>' : ''}${o.rays ? '<i class="rays"></i>' : ''}
    <i class="wave"></i><i class="wave w2"></i><i class="wave w3"></i><i class="sweep"></i>
    <div class="ttl" role="img" aria-label="${esc(o.big)}" style="--fs:${fs}px">${title}</div>
    ${o.sub ? `<div class="sub">${esc(o.sub)}</div>` : ''}`;
  stage.replaceChildren(el);
  // Filet de sécurité : un mot plus large que l'écran est réduit (polices et longueurs variables).
  const ttl = el.querySelector<HTMLElement>('.ttl')!;
  const widest = Math.max(...[...ttl.querySelectorAll<HTMLElement>('.w')].map((w) => w.offsetWidth));
  if (widest > maxW) ttl.style.setProperty('--fs', `${(fs * maxW) / widest}px`);
  setTimeout(() => el.remove(), dur + 80);
}

export interface BandOpts {
  y: number;
  h?: number;
  big: string;
  small?: string;
  tone?: Tone;
  dur?: number;
}

/** Bandeau de verre sombre qui balaie une ligne de la grille (« 20 FERMÉ », « À toi… »). */
export function band(o: BandOpts) {
  if (REDUCED_MOTION) return;
  const dur = o.dur ?? 1000;
  const el = document.createElement('div');
  el.className = `rb ${o.tone ?? 't-neon'}`;
  el.style.cssText = `--y:${o.y}px;--h:${o.h ?? 70}px;--dur:${dur}ms`;
  el.innerHTML = `<b>${esc(o.big)}</b>${o.small ? `<em>${esc(o.small)}</em>` : ''}`;
  bands.append(el);
  setTimeout(() => el.remove(), dur + 80);
}

/** Petit texte qui jaillit d'une case (« ×2 », « ×3 »). */
export function floatText(x: number, y: number, text: string, cls: string) {
  if (REDUCED_MOTION) return;
  const el = document.createElement('div');
  el.className = `ft ${cls}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  bands.append(el);
  setTimeout(() => el.remove(), 1450);
}

/** Fait défiler un nombre affiché jusqu'à sa nouvelle valeur. */
export function rollNumber(el: Element | null, from: number, to: number, ms = 600) {
  if (!el) return;
  const t0 = performance.now();
  const step = (t: number) => {
    const f = Math.min(1, (t - t0) / ms);
    el.textContent = String(Math.round(from + (to - from) * (1 - Math.pow(1 - f, 4))));
    if (f < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
