/** Une couleur par joueur : elle suit le joueur partout (carte, marques, bouton, lueur d'ambiance). */
export interface PlayerColor {
  hex: string;
  /** Même couleur en « r,g,b », pour les effets canvas et les rgba(). */
  rgb: string;
  /** Teinte HSL, pour les étincelles. */
  hue: number;
}

export const PLAYER_COLORS: PlayerColor[] = [
  { hex: '#38d9ff', rgb: '56,217,255', hue: 192 },
  { hex: '#ff5d73', rgb: '255,93,115', hue: 351 },
  { hex: '#ffb938', rgb: '255,185,56', hue: 40 },
  { hex: '#9a7bff', rgb: '154,123,255', hue: 255 },
  { hex: '#3ddc84', rgb: '61,220,132', hue: 148 },
  { hex: '#ff5fd2', rgb: '255,95,210', hue: 315 },
];

export const playerColor = (i: number) => PLAYER_COLORS[((i % 6) + 6) % 6];

/** Variables CSS à poser sur un élément pour qu'il prenne la couleur du joueur. */
export const colorVars = (i: number) => `--pc:${playerColor(i).hex};--pr:${playerColor(i).rgb}`;
