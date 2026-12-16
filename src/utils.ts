export const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) =>
  root.querySelector(sel) as T;

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => ESC[c]);

export const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export const buzz = (pattern: number | number[]) => {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* vibration indisponible */
  }
};

/** Respecte le réglage « réduire les animations » du téléphone. */
export const REDUCED_MOTION = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Centre d'un élément à l'écran. */
export const center = (el: Element): [number, number, DOMRect] => {
  const r = el.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2, r];
};
