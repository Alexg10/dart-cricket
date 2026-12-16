/**
 * Écrans cinématiques en HTML/CSS par-dessus le jeu : titre chromé 3D, bandeaux en biais,
 * flash, tremblement d'écran, textes flottants. Les styles sont dans styles/fx.css.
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
    frames.push({ transform: i === 12 ? 'none' : `translate(${rnd(-power, power) * f}px,${rnd(-power, power) * f}px) scale(${1 + 0.04 * f})` });
  }
  app.animate(frames, { duration: ms, easing: 'linear' });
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
  const big = esc(o.big);
  const fs = Math.min(150, (W * 0.9) / (o.big.length * 0.46));
  const el = document.createElement('div');
  el.className = `cine ${o.tone ?? 't-fire'}`;
  el.style.setProperty('--dur', `${dur}ms`);
  el.innerHTML = `${o.dim ? '<i class="dim"></i>' : ''}${o.rays ? '<i class="rays"></i>' : ''}
    <i class="st"></i><i class="st s2"></i><i class="st s3"></i>
    <div class="ttl" style="font-size:${fs}px"><span class="ex">${big}</span><span class="fr">${big}</span><span class="gl r">${big}</span><span class="gl c">${big}</span></div>
    ${o.sub ? `<div class="sub">${esc(o.sub)}</div>` : ''}`;
  stage.replaceChildren(el);
  // Réduit le titre s'il dépasse de l'écran (polices et longueurs variables).
  const title = el.querySelector<HTMLElement>('.ttl')!;
  const max = Math.min(W, 600) * 0.84;
  if (title.offsetWidth > max) title.style.fontSize = `${(fs * max) / title.offsetWidth}px`;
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

/** Bandeau en biais qui balaie une ligne de la grille (« 20 FERMÉ », « À toi… »). */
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
  setTimeout(() => el.remove(), 1550);
}

/** Fait défiler un nombre affiché jusqu'à sa nouvelle valeur. */
export function rollNumber(el: Element | null, from: number, to: number, ms = 500) {
  if (!el) return;
  const t0 = performance.now();
  const step = (t: number) => {
    const f = Math.min(1, (t - t0) / ms);
    el.textContent = String(Math.round(from + (to - from) * (1 - Math.pow(1 - f, 3))));
    if (f < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
