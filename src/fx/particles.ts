/**
 * Moteur de particules sur un <canvas> plein écran : feu, fumée, étincelles,
 * ondes de choc, fusées de feu d'artifice, confettis et projectiles de points.
 * Tout est dessiné avec des sprites pré-calculés et le mode « lighter » pour les lueurs.
 */
import { snd } from '../audio/sfx.ts';
import { REDUCED_MOTION, rnd } from '../utils.ts';

type Palette = HTMLCanvasElement[];
export type PaletteName = 'fire' | 'gold' | 'red' | 'neon';

interface Flame { k: 'f'; x: number; y: number; vx: number; vy: number; r: number; l: number; d: number; pal: Palette; t: number; sm: boolean }
interface Smoke { k: 's'; x: number; y: number; vx: number; vy: number; r: number; l: number; d: number }
interface Spark { k: 'k'; x: number; y: number; vx: number; vy: number; l: number; d: number; gr: number; dr: number; w: number; h: number; L: number; bn: boolean; tw: boolean }
interface Ring { k: 'r'; x: number; y: number; R: number; v: number; l: number; d: number; col: string; w: number }
interface Glow { k: 'g'; x: number; y: number; s: number; l: number; d: number }
interface Rocket { k: 'w'; x: number; y: number; vx: number; vy: number; ty: number; h: number; l: number }
interface Confetti { k: 'c'; x: number; y: number; vx: number; vy: number; w: number; h: number; r: number; vr: number; c: string; c2: string; l: number; d: number; t: number }
type Particle = Flame | Smoke | Spark | Ring | Glow | Rocket | Confetti;

interface Emitter { x: number; y: number; w: number; until: number; rate: number; sz: number; pal: Palette }
interface Projectile { el: HTMLElement; x0: number; y0: number; x1: number; y1: number; qx: number; qy: number; t0: number; dur: number; gold: boolean; onEnd: () => void }

const MAX_PARTICLES = 1500;
const SPRITE_STEPS = 24;

let cv: HTMLCanvasElement;
let cx: CanvasRenderingContext2D;
let layer: HTMLElement;
let W = innerWidth;
let H = innerHeight;
let P: Particle[] = [];
let E: Emitter[] = [];
let PJ: Projectile[] = [];
let running = false;
let last = 0;
let slowUntil = 0;

export const viewport = () => ({ W, H });

function sprite(stops: [number, string][], size = 64) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, col] of stops) g.addColorStop(o, col);
  x.fillStyle = g;
  x.fillRect(0, 0, size, size);
  return c;
}

/** Une rampe de couleurs (du plus chaud au plus froid) transformée en sprites indexés par la vie restante. */
function ramp(cols: number[][]): Palette {
  const out: Palette = [];
  for (let i = 0; i < SPRITE_STEPS; i++) {
    const t = 1 - i / (SPRITE_STEPS - 1);
    const p = t * (cols.length - 1);
    const j = Math.min(cols.length - 2, Math.floor(p));
    const f = p - j;
    const c = cols[j].map((v, k) => Math.round(v + (cols[j + 1][k] - v) * f)).join(',');
    out.push(sprite([[0, `rgba(${c},1)`], [0.35, `rgba(${c},.55)`], [1, `rgba(${c},0)`]]));
  }
  return out;
}

let PAL: Record<PaletteName, Palette>;
let SMOKE: HTMLCanvasElement;
let GLOW: HTMLCanvasElement;
const CONFETTI = [
  ['#a8f0ff', '#5fb6c8'], ['#f5dc4a', '#b89c18'], ['#7fe0a0', '#3f9a62'], ['#ff8a7a', '#c04c3e'],
  ['#ffffff', '#b5b5b5'], ['#c69bff', '#7d55c0'], ['#ff9f1a', '#b86a00'], ['#ff4fd8', '#a8208a'],
];

function resize() {
  const r = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth;
  H = innerHeight;
  cv.width = W * r;
  cv.height = H * r;
  cx.setTransform(r, 0, 0, r, 0, 0);
}

export function initParticles(canvas: HTMLCanvasElement, overlay: HTMLElement) {
  cv = canvas;
  cx = canvas.getContext('2d')!;
  layer = overlay;
  PAL = {
    fire: ramp([[255, 255, 235], [255, 236, 160], [255, 196, 70], [255, 132, 25], [235, 72, 12], [170, 28, 6], [70, 8, 4]]),
    gold: ramp([[255, 255, 255], [255, 246, 190], [255, 214, 90], [255, 170, 30], [200, 110, 10], [110, 50, 5], [40, 15, 0]]),
    red: ramp([[255, 240, 240], [255, 160, 150], [255, 70, 60], [220, 20, 30], [140, 0, 20], [60, 0, 10]]),
    neon: ramp([[255, 255, 255], [190, 250, 255], [70, 210, 255], [40, 110, 255], [150, 40, 230], [70, 0, 110]]),
  };
  SMOKE = sprite([[0, 'rgba(14,11,10,.7)'], [1, 'rgba(14,11,10,0)']]);
  GLOW = sprite([[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,235,190,.8)'], [1, 'rgba(255,150,60,0)']]);
  addEventListener('resize', resize);
  resize();
}

function start() {
  if (REDUCED_MOTION) {
    P = [];
    E = [];
    return;
  }
  if (!running) {
    running = true;
    last = performance.now();
    requestAnimationFrame(tick);
  }
}

/** Ralenti : les particules créées pendant ce temps partent au ralenti puis accélèrent. */
export const slowMo = (ms: number) => {
  slowUntil = performance.now() + ms;
};

export function fire(x: number, y: number, w: number, ms: number, o: { rate?: number; sz?: number; pal?: PaletteName } = {}) {
  if (REDUCED_MOTION) return;
  E.push({ x, y, w, until: performance.now() + ms, rate: o.rate ?? Math.max(2, w / 24), sz: o.sz ?? 1, pal: PAL[o.pal ?? 'fire'] });
  start();
}

/** Mur de flammes qui monte du bas de l'écran. */
export const fireWall = (pal: PaletteName = 'fire', ms = 1100, sz = 1.7) => fire(-20, H + 8, W + 40, ms, { rate: W / 16, sz, pal });

export interface SparkOpts {
  dir?: number; spread?: number; min?: number; max?: number; dmin?: number; dmax?: number;
  g?: number; drag?: number; w?: number; h?: number; L?: number; bounce?: boolean; tw?: boolean;
}

export function sparks(x: number, y: number, n: number, o: SparkOpts = {}) {
  if (REDUCED_MOTION) return;
  for (let i = 0; i < n; i++) {
    const a = o.dir != null ? o.dir + rnd(-(o.spread ?? 0), o.spread ?? 0) : rnd(0, Math.PI * 2);
    const s = rnd(o.min ?? 3, o.max ?? 12);
    P.push({
      k: 'k', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 1, d: rnd(o.dmin ?? 0.012, o.dmax ?? 0.028),
      gr: o.g ?? 0.25, dr: o.drag ?? 0.97, w: o.w ?? 2.2, h: o.h ?? 38, L: o.L ?? 68, bn: o.bounce !== false, tw: !!o.tw,
    });
  }
  start();
}

export function ring(x: number, y: number, o: { r0?: number; v?: number; d?: number; col?: string; w?: number } = {}) {
  if (REDUCED_MOTION) return;
  P.push({ k: 'r', x, y, R: o.r0 ?? 6, v: o.v ?? 14, l: 1, d: o.d ?? 0.035, col: o.col ?? '255,240,200', w: o.w ?? 8 });
  start();
}

export function confetti(x: number, y: number, n: number, pow = 1) {
  if (REDUCED_MOTION) return;
  for (let i = 0; i < n; i++) {
    const a = rnd(-Math.PI * 0.95, -Math.PI * 0.05);
    const s = rnd(4, 13) * pow;
    const [c, c2] = CONFETTI[i % CONFETTI.length];
    P.push({ k: 'c', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, w: rnd(6, 10), h: rnd(9, 16), r: rnd(0, 6), vr: rnd(-0.25, 0.25), c, c2, l: 1, d: rnd(0.004, 0.008), t: rnd(0, 6) });
  }
  start();
}

export function confettiRain(n = 180) {
  if (REDUCED_MOTION) return;
  for (let i = 0; i < n; i++) {
    const [c, c2] = CONFETTI[i % CONFETTI.length];
    P.push({ k: 'c', x: rnd(0, W), y: rnd(-H * 0.7, -10), vx: rnd(-1.5, 1.5), vy: rnd(1, 3), w: rnd(6, 10), h: rnd(9, 16), r: rnd(0, 6), vr: rnd(-0.2, 0.2), c, c2, l: 1, d: rnd(0.003, 0.005), t: rnd(0, 6) });
  }
  start();
}

function burst(x: number, y: number, h: number) {
  sparks(x, y, 95, { min: 1, max: 8.5, g: 0.065, drag: 0.962, dmin: 0.008, dmax: 0.016, h, L: 64, tw: true, w: 2.2, bounce: false });
  sparks(x, y, 24, { min: 0.5, max: 4, g: 0.04, drag: 0.95, h, L: 92, w: 2.6, bounce: false, dmin: 0.02, dmax: 0.035 });
  ring(x, y, { col: '255,255,255', v: 8, w: 3, d: 0.05 });
  P.push({ k: 'g', x, y, s: 120, l: 1, d: 0.06 });
  snd.pop();
  snd.crackle(0.1, 8);
}

export function rocket(x: number, ty: number, h: number, delay = 0) {
  setTimeout(() => {
    if (REDUCED_MOTION) return;
    P.push({ k: 'w', x, y: H + 10, vx: rnd(-1.2, 1.2), vy: -rnd(15, 19) * (H / 800), ty, h, l: 1 });
    snd.whoosh();
    start();
  }, delay);
}

export function fireworks(n = 5, spacing = 280) {
  for (let i = 0; i < n; i++) rocket(rnd(W * 0.12, W * 0.88), rnd(H * 0.12, H * 0.42), rnd(0, 360), i * spacing);
}

/** Un texte (ex. « +60 ») qui vole en courbe d'un point à un autre en laissant une traînée. */
export function projectile(x0: number, y0: number, x1: number, y1: number, text: string, gold: boolean, onEnd: () => void, delay = 0) {
  const launch = () => {
    if (REDUCED_MOTION) {
      onEnd();
      return;
    }
    const el = document.createElement('div');
    el.className = 'proj' + (gold ? ' gold' : '');
    el.textContent = text;
    layer.append(el);
    PJ.push({ el, x0, y0, x1, y1, qx: (x0 + x1) / 2 + rnd(-60, 60), qy: Math.min(y0, y1) - rnd(90, 160), t0: performance.now(), dur: 620, gold, onEnd });
    snd.zap();
    start();
  };
  if (delay) setTimeout(launch, delay);
  else launch();
}

function updateProjectiles(now: number) {
  PJ = PJ.filter((p) => {
    const t = Math.min(1, (now - p.t0) / p.dur);
    const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const u = 1 - e;
    const x = u * u * p.x0 + 2 * u * e * p.qx + e * e * p.x1;
    const y = u * u * p.y0 + 2 * u * e * p.qy + e * e * p.y1;
    p.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) scale(${1 + 0.5 * Math.sin(t * Math.PI)})`;
    P.push({ k: 'k', x, y, vx: rnd(-1, 1), vy: rnd(-1, 1), l: 1, d: 0.05, gr: 0.05, dr: 0.95, w: 3, h: p.gold ? 42 : 8, L: 62, bn: false, tw: false });
    if (t >= 1) {
      p.el.remove();
      p.onEnd();
      return false;
    }
    return true;
  });
}

function update(k: number) {
  const born: Particle[] = [];
  for (const p of P) {
    switch (p.k) {
      case 'f':
        p.t += 0.15 * k;
        p.vx += Math.sin(p.t) * 0.05 * k;
        p.x += p.vx * k;
        p.y += p.vy * k;
        p.vy -= 0.03 * k;
        p.l -= p.d * k;
        if (p.sm && p.l < 0.35) {
          p.sm = false;
          born.push({ k: 's', x: p.x, y: p.y, vx: p.vx * 0.5, vy: p.vy * 0.45, r: p.r * 0.9, l: 1, d: rnd(0.008, 0.014) });
        }
        break;
      case 's':
        p.x += p.vx * k;
        p.y += p.vy * k;
        p.vy *= Math.pow(0.99, k);
        p.r += 0.4 * k;
        p.l -= p.d * k;
        break;
      case 'k': {
        const dr = Math.pow(p.dr, k);
        p.vy += p.gr * k;
        p.vx *= dr;
        p.vy *= dr;
        p.x += p.vx * k;
        p.y += p.vy * k;
        if (p.bn && p.y > H - 3 && p.vy > 0) {
          p.y = H - 3;
          p.vy *= -0.42;
          p.vx *= 0.7;
        }
        p.l -= p.d * k;
        break;
      }
      case 'r':
        p.R += p.v * k;
        p.v *= Math.pow(0.92, k);
        p.l -= p.d * k;
        break;
      case 'g':
        p.l -= p.d * k;
        break;
      case 'w':
        p.vy += 0.2 * k;
        p.x += p.vx * k;
        p.y += p.vy * k;
        born.push({ k: 'k', x: p.x, y: p.y, vx: rnd(-0.6, 0.6), vy: rnd(0.5, 2), l: 1, d: 0.045, gr: 0.04, dr: 0.96, w: 2, h: 40, L: 70, bn: false, tw: false });
        if (p.vy > -2.5 || p.y <= p.ty) {
          p.l = 0;
          burst(p.x, p.y, p.h);
        }
        break;
      case 'c':
        p.vy += 0.12 * k;
        p.vx *= Math.pow(0.985, k);
        p.vy *= Math.pow(0.99, k);
        p.t += 0.1 * k;
        p.x += (p.vx + Math.sin(p.t) * 0.9) * k;
        p.y += p.vy * k;
        p.r += p.vr * k;
        p.l -= p.d * k;
        if (p.y > H + 30) p.l = 0;
        break;
    }
  }
  for (const b of born) P.push(b);
  P = P.filter((p) => p.l > 0);
}

function draw() {
  // Fumée et confettis : mélange normal (la fumée assombrit).
  cx.globalCompositeOperation = 'source-over';
  for (const p of P) {
    if (p.k === 's') {
      cx.globalAlpha = Math.max(0, p.l) * 0.35;
      cx.drawImage(SMOKE, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    } else if (p.k === 'c') {
      const flip = Math.cos(p.r * 1.7);
      cx.globalAlpha = Math.min(1, p.l * 3);
      cx.save();
      cx.translate(p.x, p.y);
      cx.rotate(p.r);
      cx.scale(1, flip);
      cx.fillStyle = flip > 0 ? p.c : p.c2;
      cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      cx.restore();
    }
  }
  // Tout ce qui brille : mélange additif.
  cx.globalCompositeOperation = 'lighter';
  cx.lineCap = 'round';
  for (const p of P) {
    const L = Math.max(0, p.l);
    switch (p.k) {
      case 'f': {
        const s = p.pal[Math.max(0, Math.min(SPRITE_STEPS - 1, Math.floor(L * (SPRITE_STEPS - 1))))];
        const r = p.r * (1.25 - 0.55 * (1 - L));
        cx.globalAlpha = Math.min(1, L * 2.4) * 0.85;
        cx.drawImage(s, p.x - r, p.y - r, r * 2, r * 2);
        break;
      }
      case 'k': {
        const a = L * (p.tw && Math.random() < 0.35 ? 0.15 : 1);
        cx.globalAlpha = 1;
        cx.strokeStyle = `hsla(${p.h},100%,${p.L}%,${a})`;
        cx.lineWidth = p.w * (0.35 + L * 0.65);
        cx.beginPath();
        cx.moveTo(p.x - p.vx * 1.8, p.y - p.vy * 1.8);
        cx.lineTo(p.x, p.y);
        cx.stroke();
        break;
      }
      case 'r':
        cx.globalAlpha = 1;
        cx.strokeStyle = `rgba(${p.col},${L})`;
        cx.lineWidth = Math.max(0.5, p.w * L);
        cx.beginPath();
        cx.arc(p.x, p.y, Math.max(0, p.R), 0, Math.PI * 2);
        cx.stroke();
        break;
      case 'w':
        cx.globalAlpha = 1;
        cx.drawImage(GLOW, p.x - 14, p.y - 14, 28, 28);
        break;
      case 'g': {
        const r = p.s * (1.4 - L * 0.4);
        cx.globalAlpha = L;
        cx.drawImage(GLOW, p.x - r, p.y - r, r * 2, r * 2);
        break;
      }
    }
  }
  cx.globalCompositeOperation = 'source-over';
  cx.globalAlpha = 1;
}

function tick(now: number) {
  // Le premier dt peut être négatif (l'horloge de rAF est en retard sur performance.now()) : on le borne.
  const dt = Math.max(0, Math.min(now - last, 50));
  last = now;
  const k = (dt / 16.67) * (now < slowUntil ? 0.25 : 1);
  cx.clearRect(0, 0, W, H);

  E = E.filter((e) => e.until > now);
  for (const e of E) {
    for (let n = e.rate * k; n > 0; n -= 1) {
      if (Math.random() < n) {
        P.push({ k: 'f', x: e.x + rnd(0, e.w), y: e.y + rnd(-6, 6), vx: rnd(-0.5, 0.5), vy: rnd(-3.8, -1.7) * e.sz, r: rnd(10, 22) * e.sz, l: 1, d: rnd(0.017, 0.03), pal: e.pal, t: rnd(0, 6), sm: Math.random() < 0.12 });
      }
    }
  }
  updateProjectiles(now);
  if (P.length > MAX_PARTICLES) P.splice(0, P.length - MAX_PARTICLES);
  update(k);
  draw();

  if (P.length || E.length || PJ.length) requestAnimationFrame(tick);
  else {
    running = false;
    cx.clearRect(0, 0, W, H);
  }
}
