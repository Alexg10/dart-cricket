/** Messages « à boire » qui tombent de temps en temps : tournée à payer, shot à s'offrir. */

export type DrinkKind = 'pay' | 'shot';

export const DRINKS: Record<DrinkKind, { emoji: string; label: string; lines: string[] }> = {
  // Un mauvais coup : on paie
  pay: {
    emoji: '🍺',
    label: 'TOURNÉE',
    lines: [
      'Tu vas devoir payer ta tournée.',
      'Tournée générale, et c\'est pour toi.',
      'Ça, ça se paie. Au bar !',
      'Une gorgée pour la honte.',
      'Cul sec, c\'est la règle.',
      'Les autres choisissent ta boisson.',
    ],
  },
  // Un beau coup : on célèbre
  shot: {
    emoji: '🥃',
    label: 'SHOT',
    lines: [
      'Ça mérite un shot.',
      'Un shot pour le champion !',
      'Pour ça, tout le monde trinque.',
      'Offre-toi un shot, tu l\'as mérité.',
      'Tu désignes qui boit à ta place.',
    ],
  },
};

export const pickDrink = (kind: DrinkKind) => {
  const { lines } = DRINKS[kind];
  return lines[Math.floor(Math.random() * lines.length)];
};
