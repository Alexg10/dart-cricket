/**
 * Répliques de trash talk. {p} = celui qui parle, {o} = celui qui prend, {pts} et {n} selon l'événement.
 * « soft » : chambrage entre potes. « hard » : insultes, ajoutées au niveau « Sans filtre ».
 */

export type Kind = 'zero1' | 'zero2' | 'zero3' | 'king' | 'rematch' | 'win' | 'start';

export interface Pool {
  soft: string[];
  hard: string[];
}

export const LINES: Record<Kind, Pool> = {
  // Premier tour à zéro ({o} = le joueur qui a tout raté, {p} = celui qui le charrie)
  zero1: {
    soft: [
      'Zéro pointé pour {o} !',
      'Tu visais le mur, {o} ?',
      'La cible est à gauche, {o}.',
      'Un tour entier et rien, {o}. Quel talent.',
      'Aïe aïe aïe, {o}.',
      "{o}, t'as les mains en beurre ?",
    ],
    hard: [
      "Putain {o}, t'es vraiment nul.",
      'Quel tocard ce {o} !',
      "{o} lance comme il réfléchit : n'importe comment.",
      'Zéro ! Espèce de gros looser de {o} !',
      'Même aveugle je ferais mieux que toi, bouffon.',
    ],
  },
  // Deuxième tour à zéro d'affilée
  zero2: {
    soft: [
      'Deux tours à zéro, {o} ! Tu fais exprès ?',
      'Et de deux, {o}. Tout le monde regarde.',
      '{o} confirme : il sait pas viser.',
      'Deux fois rien, ça commence à se voir, {o}.',
    ],
    hard: [
      "Deux tours à zéro d'affilée, {o}. T'es vraiment une merde.",
      "Doublé de nullité pour {o}, bravo l'artiste.",
      'Deux fois ! Mais quel boulet, ce {o}.',
      'Même le mur a honte de toi, {o}.',
    ],
  },
  // Troisième tour à zéro d'affilée : {o} change de nom
  zero3: {
    soft: [
      'Trois tours à zéro, {o} ! Tu perds ton prénom.',
      "{o} n'a plus de nom : trois zéros de suite.",
      'Ça suffit, {o}. Nouveau nom, nouveau départ.',
    ],
    hard: [
      "TROIS tours à zéro ! {o}, t'es une catastrophe ambulante.",
      "{o} a raté trois tours de suite. On t'enlève ton prénom, tocard.",
      'Hat trick de la honte pour {o} ! Quel gros nul !',
      'Trois zéros, {o}. Va te cacher sous la table, minable.',
    ],
  },
  // Élection du roi des ratés ({o} = l'élu, {pts} = son nombre de ratés)
  king: {
    soft: [
      '{o} est élu roi des ratés avec {pts} ratés ! Applaudissez.',
      '{pts} ratés. {o}, tu mérites cette couronne.',
      'Félicitations {o}, champion toutes catégories du raté.',
    ],
    hard: [
      '{o}, {pts} ratés ! Tu es la honte de la cible.',
      'Roi des ratés : {o}. {pts} fois à côté, quel gros nul !',
      '{o} a raté {pts} fois. Même un aveugle viserait mieux, tocard.',
    ],
  },
  // Revanche : {p} a gagné, {o} était dernier
  rematch: {
    soft: [
      'Revanche ! {o}, prépare-toi à reperdre.',
      '{o} veut sa revanche. Trop mignon.',
      'Rebelote, {o}. Même résultat prévu.',
      "{o} commence avec le clown, c'est la tradition.",
    ],
    hard: [
      "Revanche ? T'as déjà perdu, {o}, sale tocard.",
      '{o} était dernier. Ça va être encore plus humiliant.',
      'Reviens, {o}, que je t’humilie encore, minable.',
      '{o} remet ça. Les masochistes, ça existe.',
    ],
  },
  // Victoire : {p} gagne, {o} finit dernier
  win: {
    soft: [
      '{p} gagne ! {o}, tu as fait de ton mieux. Non.',
      'GG {p}. {o}, tu paies la tournée.',
      "{o}, c'est dur d'être dernier, n'est-ce pas ?",
    ],
    hard: [
      '{p} gagne ! {o}, tu es la honte de la soirée.',
      '{o} finit dernier. Normal, c\'est un gros nul.',
      "Ciao {o}, tocard ! {p} t'a explosé.",
      '{p} est le roi, {o} est le bouffon.',
    ],
  },
  start: {
    soft: [
      "C'est parti ! Que le meilleur gagne. Donc moi.",
      'Préparez-vous à perdre, {o}.',
      '{o}, tu peux déjà dire adieu à la victoire.',
    ],
    hard: [
      'Je vais vous défoncer, {o} en premier.',
      'Préparez les mouchoirs, bande de nazes.',
      "{o}, t'as déjà perdu, sale tocard.",
    ],
  },
};

/** Vacheries manuelles : emoji lancé, gros titre à l'écran et répliques ({o} = la cible). */
export interface Taunt {
  key: string;
  emoji: string;
  label: string;
  big: string;
  tone: 't-fire' | 't-gold' | 't-neon' | 't-red' | 't-green';
  soft: string[];
  hard: string[];
}

export const TAUNTS: Taunt[] = [
  {
    key: 'tomato',
    emoji: '🍅',
    label: 'Tomate',
    big: 'SPLASH',
    tone: 't-red',
    soft: ['Une tomate pour {o} !', "Ça, c'est pour ton lancer, {o}.", 'Dégustation de légumes, {o} ?'],
    hard: ['Prends ça dans la gueule, {o} !', "{o}, t'es juste bon à te faire lancer des tomates.", 'Splash ! Essuie-toi, minable.'],
  },
  {
    key: 'poop',
    emoji: '💩',
    label: 'Caca',
    big: 'MERDE',
    tone: 't-green',
    soft: ['Cadeau pour {o}.', '{o}, ça sent le caca ici.', 'Voilà ce que valent tes lancers, {o}.'],
    hard: ["Ton jeu c'est de la merde, {o}.", 'Mange-ça, {o}, ça te ressemble.', "T'es un gros tas de merde, {o}."],
  },
  {
    key: 'clown',
    emoji: '🤡',
    label: 'Clown',
    big: 'CLOWN',
    tone: 't-fire',
    soft: ['Bravo le clown, {o}.', 'Où est le cirque, {o} ?', "{o}, c'est ton nez rouge ou t'as honte ?"],
    hard: ['{o}, bouffon de service, salue le public.', 'Quel clown ce {o}, vraiment.', "T'es là pour faire rire, {o}, c'est réussi."],
  },
  {
    key: 'skull',
    emoji: '💀',
    label: 'RIP',
    big: 'RIP',
    tone: 't-neon',
    soft: ['{o} est mort. Paix à son score.', 'RIP {o}, mort au combat.', 'Une minute de silence pour {o}.'],
    hard: ['{o} est mort, personne ne le regrettera.', 'Creuse ta tombe, {o}.', 'Tu es déjà mort, {o}. Tocard.'],
  },
  {
    key: 'cry',
    emoji: '😭',
    label: 'Pleure',
    big: 'SNIF',
    tone: 't-neon',
    soft: ['Bouh, {o} va pleurer.', 'Un mouchoir pour {o} !', "Pleure pas, {o}, c'est juste un jeu."],
    hard: ['Va chialer dans ton coin, {o}.', '{o} pleure comme une madeleine, quelle honte.', 'Sors les mouchoirs, le looser pleure.'],
  },
  {
    key: 'chicken',
    emoji: '🐔',
    label: 'Poule',
    big: 'POULE',
    tone: 't-gold',
    soft: ['Cot cot cot, {o} !', 'Une poule mouillée, ce {o}.', "{o}, t'as peur de la cible ?"],
    hard: ["T'es qu'une poule mouillée, {o}.", 'Cot cot, {o}, couille molle !', 'Dégonflé de {o}.'],
  },
];
