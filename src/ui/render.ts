import { winFx } from '../fx/effects.ts';
import { NUMS, isDead, label, ranking, type GameState } from '../game/rules.ts';
import { game, inGame, setup, state, save } from '../state/store.ts';
import { $, esc } from '../utils.ts';
import { colorVars, playerColor } from './colors.ts';
import { icons, targets, cross } from './icons.ts';

/** État de l'interface qui n'a pas besoin d'être sauvegardé. */
export const ui = {
  mod: 1,
  layer: null as string | null,
  winTimer: undefined as number | undefined,
  /** Écran affiché au dernier rendu : les animations d'arrivée ne jouent qu'au changement d'écran. */
  shown: '' as '' | 'setup' | 'game',
  /** Nombre de fléchettes déjà affichées, pour n'animer que la dernière arrivée. */
  slots: 0,
};

const app = () => $('#app');

export function render() {
  if (inGame()) renderGame();
  else renderSetup();
}

export function cancelWinTimer() {
  clearTimeout(ui.winTimer);
  ui.winTimer = undefined;
}

function renderSetup() {
  const n = setup.count;
  const ongoing = !!game.cfg && game.events.length > 0 && state().winner < 0;
  const seg = (action: string, items: [string, string, boolean][]) =>
    `<div class="seg">${items.map(([v, txt, on]) => `<button data-a="${action}" data-v="${v}" class="${on ? 'on' : ''}">${txt}</button>`).join('')}</div>`;

  ui.shown = 'setup';
  document.body.style.setProperty('--amb', playerColor(0).hex);
  app().innerHTML = `<main class="setup">
    <div class="hero"><h2>Cricket<span>Arcade</span></h2><p>Le marqueur de fléchettes qui réagit à chaque coup.</p></div>
    ${ongoing ? '<button class="resume" data-a="resume">Reprendre la partie en cours</button>' : ''}
    <section><h3>Joueurs</h3>
      ${seg('count', [2, 3, 4, 5, 6].map((c) => [String(c), String(c), c === n]))}
      <div class="names">${Array.from({ length: n }, (_, i) =>
        `<label style="${colorVars(i)};--i:${i}"><span>${i + 1}</span><input data-i="${i}" maxlength="14" placeholder="Joueur ${i + 1}" value="${esc(setup.names[i] ?? '')}" autocomplete="off"></label>`).join('')}</div>
      <button class="ghost" data-a="shuffle">Mélanger l'ordre de passage</button>
    </section>
    <section><h3>Mode de jeu</h3>
      ${seg('mode', [['cut', 'Cut-throat', setup.mode === 'cut'], ['std', 'Classique', setup.mode === 'std']])}
      <p class="hint">${setup.mode === 'cut'
        ? "Une fois un numéro fermé, chaque touche en plus ajoute des points aux joueurs qui ne l'ont pas encore fermé. Le score le plus bas gagne."
        : "Une fois un numéro fermé, chaque touche en plus vous rapporte des points tant qu'un adversaire ne l'a pas fermé. Le score le plus haut gagne."}</p>
    </section>
    <section><h3>Son</h3>
      ${seg('snd', [['1', 'Activé', setup.sound], ['0', 'Coupé', !setup.sound]])}
    </section>
    <button class="start" data-a="start">JOUER</button>
  </main>`;

  app().querySelectorAll<HTMLInputElement>('.names input').forEach((input) =>
    input.addEventListener('input', () => {
      setup.names[Number(input.dataset.i)] = input.value;
      save();
    }),
  );
}

function renderGame() {
  const st = state();
  const cfg = game.cfg!;
  const { marks, scores, cur, round, darts, winner, N } = st;
  // À 2 joueurs, les numéros sont au centre ; à 3-6, à gauche.
  const cols = N === 2 ? 'minmax(0,1fr) 76px minmax(0,1fr)' : N > 4 ? `44px repeat(${N},minmax(50px,1fr))` : `64px repeat(${N},minmax(0,1fr))`;
  const order: (number | 'n')[] = N === 2 ? [0, 'n', 1] : ['n', ...Array(N).keys()];
  const best = cfg.mode === 'cut' ? Math.min(...scores) : Math.max(...scores);
  const anyPoints = scores.some((s) => s > 0);

  const fresh = ui.shown !== 'game';
  ui.shown = 'game';
  document.body.style.setProperty('--amb', playerColor(cur).hex);
  const newSlot = darts.length > ui.slots ? darts.length - 1 : -1;
  ui.slots = darts.length;

  let grid = '';
  for (const [c, o] of order.entries()) {
    grid += o === 'n'
      ? `<div class="rhead" style="--k:${c}">Manche<b>${round}</b></div>`
      : `<div class="pcard ${o === cur ? 'cur' : ''} ${anyPoints && scores[o] === best ? 'lead' : ''}" data-p="${o}" style="${colorVars(o)};--k:${c}"><div class="pn">${esc(cfg.players[o])}</div><div class="ps">${scores[o]}</div></div>`;
  }
  for (const [r, n] of NUMS.entries()) {
    const dead = isDead(marks, n);
    const hot = !dead && marks[cur][n] >= 3;
    for (const [c, o] of order.entries()) {
      const k = (r + 1) * order.length + c;
      grid += o === 'n'
        ? `<div class="num ${dead ? 'dead' : hot ? 'hot' : ''}" data-n="${n}" style="${colorVars(cur)};--k:${k}">${n}</div>`
        : `<div class="cell ${o === cur ? 'curcol' : ''} ${marks[o][n] >= 3 ? (dead ? 'deadc' : 'closed') : ''}" data-p="${o}" data-n="${n}" style="${colorVars(o)};--k:${k}">${(N > 4 ? cross : targets)(marks[o][n])}</div>`;
    }
  }

  const full = darts.length >= 3 || winner >= 0;
  const slots = [0, 1, 2].map((i) => {
    const d = darts[i];
    if (!d) return '<div class="slot">–</div>';
    return `<div class="slot f ${d.n === 0 ? 'miss' : ''} ${d.m === 3 ? 't3' : ''} ${i === newSlot ? 'new' : ''}">${label(d)}${d.gain.length ? `<i>+${d.gain[0][1]}</i>` : ''}</div>`;
  }).join('');
  const num = (n: number) => `<button data-a="num" data-v="${n}" ${full || (n === 25 && ui.mod === 3) ? 'disabled' : ''}>${n}</button>`;
  const dis = (b: boolean) => (b ? 'disabled' : '');
  // Décale les animations en boucle pour qu'elles ne repartent pas de zéro à chaque rendu.
  const phase = Math.round(performance.now() % 2400);

  app().innerHTML = `<header>
    <button class="icon" data-a="menu" aria-label="Menu">${icons.menu}</button>
    <h1>CRICKET<small>${cfg.mode === 'cut' ? 'Cut-throat' : 'Classique'}</small></h1>
    <button class="icon ${setup.sound ? '' : 'off'}" data-a="snd" data-v="${setup.sound ? 0 : 1}" aria-label="Son">${setup.sound ? icons.sound : icons.mute}</button>
    <button class="icon" data-a="undo" aria-label="Annuler" ${dis(!game.events.length)}>${icons.undo}</button>
    <button class="icon" data-a="redo" aria-label="Rétablir" ${dis(!game.redo.length)}>${icons.redo}</button>
  </header>
  <div class="board n${N} ${fresh ? 'fresh' : ''}" style="grid-template-columns:${cols};--d:-${phase}ms">${grid}</div>
  <div class="turn" style="${colorVars(cur)}"><div class="who">${esc(cfg.players[cur])}</div>${slots}</div>
  <div class="pad" style="${colorVars(cur)}">
    ${num(20)}${num(19)}${num(18)}${num(17)}
    ${num(16)}${num(15)}${num(25)}<button class="miss" data-a="miss" ${dis(full)}>Raté</button>
    <button class="mod ${ui.mod === 2 ? 'on' : ''}" data-a="mod" data-v="2" ${dis(full)}>Double</button>
    <button class="mod ${ui.mod === 3 ? 'on' : ''}" data-a="mod" data-v="3" ${dis(full)}>Triple</button>
    <button class="miss" data-a="back" aria-label="Effacer la dernière fléchette" ${dis(!(darts.length && winner < 0))}>${icons.back}</button>
    <button class="enter ${darts.length >= 3 && winner < 0 ? 'go' : ''}" data-a="enter" ${dis(winner >= 0)}>Entrée${icons.enter}</button>
  </div>`;

  if (winner >= 0 && !ui.layer && ui.winTimer === undefined) {
    const wait = winFx(st);
    ui.winTimer = window.setTimeout(() => {
      ui.winTimer = undefined;
      const now = state();
      if (now.winner >= 0 && !ui.layer && inGame()) showWin(now);
    }, wait);
  }
}

export function openLayer(id: string, html: string) {
  ui.layer = id;
  $('#layer').innerHTML = `<div class="veil" data-a="${id === 'win' ? '' : 'close'}"><div class="sheet">${html}</div></div>`;
}

export function closeLayer() {
  ui.layer = null;
  $('#layer').innerHTML = '';
}

function showWin(st: GameState) {
  const cfg = game.cfg!;
  openLayer('win', `<h2>${esc(cfg.players[st.winner])} gagne</h2>
    <div class="rank">${ranking(st, cfg.mode).map((i, r) => `<div style="${colorVars(i)};--i:${r}"><span>${esc(cfg.players[i])}</span><span>${st.scores[i]}</span></div>`).join('')}</div>
    <button class="pri" data-a="rematch">Revanche</button>
    <button data-a="newgame">Nouvelle partie</button>
    <button data-a="undo">Annuler la dernière fléchette</button>`);
}

export const openMenu = () =>
  openLayer('menu', `<h2>Menu</h2>
    <button data-a="rules">Règles et récompenses</button>
    <button data-a="rematch">Recommencer avec les mêmes joueurs</button>
    <button data-a="newgame">Nouvelle partie (changer les joueurs)</button>
    <button data-a="close">Fermer</button>`);

export const openRules = () =>
  openLayer('rules', `<h2>Règles</h2>
    <p>On joue sur le 20, 19, 18, 17, 16, 15 et le bull (25). Simple = 1 marque, double = 2, triple = 3. Le bull simple vaut 1 marque, le bull central 2.</p>
    <p>Chaque marque allume un feu (à 5 ou 6 joueurs : /, puis X, puis X cerclé). Quand les 3 marques sont faites (en vert), le numéro est fermé.</p>
    <p><b>Cut-throat :</b> sur un numéro que vous avez fermé, chaque marque en plus donne sa valeur en points à chaque adversaire qui ne l'a pas encore fermé. Le premier qui ferme tout avec le score le plus bas (ou égal) gagne.</p>
    <p><b>Classique :</b> les points vont à vous, et il faut le score le plus haut.</p>
    <p>Un numéro fermé par tout le monde passe en rouge : il ne rapporte plus rien. Un numéro en jaune est un numéro où le joueur actuel peut marquer.</p>
    <p><b>Récompenses du tour :</b> 5 à 9 marks (marques utiles en 3 fléchettes), White Horse (3 triples sur 3 numéros différents), Three in a bed (3 triples sur le même numéro), Hat trick (3 bulls).</p>
    <button data-a="close">OK</button>`);
