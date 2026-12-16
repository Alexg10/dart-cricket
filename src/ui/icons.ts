const svg = (paths: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;

export const icons = {
  menu: svg('<path d="M4 7h16M4 12h16M4 17h10"/>'),
  undo: svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'),
  redo: svg('<path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>'),
  sound: svg('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>'),
  mute: svg('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="m17 9 5 6M22 9l-5 6"/>'),
  back: svg('<path d="M20 5H9l-6 7 6 7h11z"/><path d="m13 9.5 4 5m0-5-4 5"/>'),
  enter: svg('<path d="M5 12h13"/><path d="m13 6 6 6-6 6"/>'),
};

/** Une marque : une capsule. Son état (éteinte, allumée, fermée) se règle en CSS. */
const mark = (on: boolean) =>
  `<svg class="feu${on ? ' on' : ''}" viewBox="0 0 10 32" aria-hidden="true"><rect class="r" width="10" height="32" rx="5"/></svg>`;

/** Les 3 marques d'un joueur sur un numéro. */
export const targets = (marks: number) => `<div class="feux">${[0, 1, 2].map((i) => mark(i < marks)).join('')}</div>`;

/** Version à croix (5-6 joueurs) : / puis X puis X cerclé. */
export const cross = (marks: number) =>
  `<div class="feux"><svg class="feu cross m${Math.min(3, marks)}${marks ? ' on' : ''}" viewBox="0 0 40 40"><path class="s1" d="M9 31 31 9"/><path class="s2" d="M9 9 31 31"/><circle class="s3" cx="20" cy="20" r="16"/></svg></div>`;
