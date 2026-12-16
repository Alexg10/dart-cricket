const svg = (paths: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;

export const icons = {
  menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  undo: svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'),
  redo: svg('<path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>'),
  sound: svg('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>'),
  mute: svg('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="m17 9 5 6M22 9l-5 6"/>'),
};

const target = (on: boolean) =>
  `<svg class="feu${on ? ' on' : ''}" viewBox="0 0 40 40"><circle class="o" cx="20" cy="20" r="17"/><circle cx="20" cy="20" r="10.5"/><circle class="c" cx="20" cy="20" r="4.5"/></svg>`;

/** Les 3 feux d'un joueur sur un numéro. */
export const targets = (marks: number) => `<div class="feux">${[0, 1, 2].map((i) => target(i < marks)).join('')}</div>`;
