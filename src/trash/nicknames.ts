/**
 * Tours à zéro : 🤡 au premier, 💩 au deuxième, 💀 au troisième. Au troisième d'affilée,
 * le prénom est remplacé par un surnom jusqu'à ce que le joueur touche enfin quelque chose.
 */

export const ZERO_EMOJI = ['🤡', '💩', '💀'] as const;
export const zeroEmoji = (streak: number) => ZERO_EMOJI[Math.min(streak, 3) - 1];

const DEAD = ['Le Mort', 'Le Fantôme', 'Le Zéro', "Le Courant d'air"];

/** Surnom d'un joueur, ou null s'il garde son prénom. */
export const nicknameFor = (player: number, streak: number): string | null =>
  streak >= 3 ? DEAD[(player + streak) % DEAD.length] : null;
