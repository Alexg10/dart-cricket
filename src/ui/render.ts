import { winFx } from '../fx/effects.ts';
import { NUMS, isDead, label, lastElection, ranking, seriesWins, turnStats, type GameState } from '../game/rules.ts';
import { nicknameFor, zeroEmoji } from '../trash/nicknames.ts';
import { shameRows, type ShameRow } from '../trash/shame.ts';
import { taunts } from '../trash/talk.ts';
import { game, inGame, setup, state, save } from '../state/store.ts';
import { $, esc } from '../utils.ts';
import { icons, targets } from './icons.ts';

/** État de l'interface qui n'a pas besoin d'être sauvegardé. */
export const ui = {
  mod: 1,
  layer: null as string | null,
  winTimer: undefined as number | undefined,
  /** Vacherie en préparation : qui parle, qui est visé, texte libre en cours de saisie. */
  roast: { from: 0, to: 1, text: '' },
  shame: [] as ShameRow[],
};

export const TRASH_LABELS = ['Coupé', 'Chambrage', 'Sans filtre'];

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

  app().innerHTML = `<header><span class="icon"></span><h1>CRICKET TRASH</h1><span class="icon"></span></header>
  <main class="setup">
    ${ongoing ? '<button class="resume" data-a="resume">Reprendre la partie en cours</button>' : ''}
    <section><h2>Nombre de joueurs</h2>
      ${seg('count', [2, 3, 4, 5, 6].map((c) => [String(c), String(c), c === n]))}
      <div class="names">${Array.from({ length: n }, (_, i) =>
        `<label><span>${i + 1}</span><input data-i="${i}" maxlength="14" placeholder="Joueur ${i + 1}" value="${esc(setup.names[i] ?? '')}" autocomplete="off"></label>`).join('')}</div>
      <button class="ghost" data-a="shuffle">Mélanger l'ordre de passage</button>
    </section>
    <section><h2>Mode de jeu</h2>
      ${seg('mode', [['cut', 'Cut-throat', setup.mode === 'cut'], ['std', 'Classique', setup.mode === 'std']])}
      <p class="hint">${setup.mode === 'cut'
        ? "Une fois un numéro fermé, chaque touche en plus ajoute des points aux joueurs qui ne l'ont pas encore fermé. Le score le plus bas gagne."
        : "Une fois un numéro fermé, chaque touche en plus vous rapporte des points tant qu'un adversaire ne l'a pas fermé. Le score le plus haut gagne."}</p>
    </section>
    <section><h2>Trash talk</h2>
      ${seg('trash', TRASH_LABELS.map((t, i) => [String(i), t, setup.trash === i]))}
      <p class="hint">${['Pas de réplique : un marqueur tout propre.', "Au changement de joueur, un tour à zéro est chambré : 🤡, puis 💩, puis 💀 et le nom change. Gentil, mais ça pique.", "Insultes autorisées. Le bouton 🔥 balance une tomate au joueur de ton choix."][setup.trash]}</p>
    </section>
    <section><h2>Tournées et shots</h2>
      ${seg('drinks', [['1', 'Activé', setup.drinks], ['0', 'Coupé', !setup.drinks]])}
      <p class="hint">${setup.drinks ? "De temps en temps : « Tu vas devoir payer ta tournée » après un mauvais coup, « Ça mérite un shot » après un beau." : 'Aucun message à boire.'}</p>
    </section>
    <section><h2>Son</h2>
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
  const cols = N === 2 ? 'minmax(0,1fr) 76px minmax(0,1fr)' : `64px repeat(${N},minmax(0,1fr))`;
  const order: (number | 'n')[] = N === 2 ? [0, 'n', 1] : ['n', ...Array(N).keys()];
  const best = cfg.mode === 'cut' ? Math.min(...scores) : Math.max(...scores);
  const anyPoints = scores.some((s) => s > 0);
  const ts = turnStats(cfg, game.events);
  // Badge du tour à zéro : 🤡, 💩 puis 💀. Le dernier de la partie d'avant a son clown jusqu'à la fin de son premier tour.
  const badge = (o: number) => (ts.streak[o] > 0 ? zeroEmoji(ts.streak[o]) : game.handicap.includes(o) && ts.played[o] === 0 ? '🤡' : '');
  const king = lastElection(cfg, game.events)?.winners ?? [];
  const nicks = cfg.players.map((_, o) => (setup.trash ? nicknameFor(o, ts.streak[o]) : null));
  const wins = seriesWins(N, game.history, winner);
  const serie = game.history.length ? ` · ${cfg.players.map((p, i) => `${esc(p.replace(/^Joueur (\d)$/, 'J$1').slice(0, 7))} ${wins[i]}`).join(' · ')}` : '';

  let grid = '';
  for (const o of order) {
    grid += o === 'n'
      ? `<div class="rhead">Manche<b>${round}</b></div>`
      : `<div class="pcard ${o === cur ? 'cur' : ''} ${anyPoints && scores[o] === best ? 'lead' : ''}" data-p="${o}">${setup.trash && king.includes(o) ? '<i class="king" title="Roi des ratés">👑</i>' : ''}${setup.trash && badge(o) ? `<i class="loser" title="Tour à zéro">${badge(o)}</i>` : ''}<div class="pn${nicks[o] ? ' nick' : ''}">${esc(winner === o && setup.trash ? 'Le Boss' : (nicks[o] ?? cfg.players[o]))}</div><div class="ps">${scores[o]}</div></div>`;
  }
  for (const n of NUMS) {
    const dead = isDead(marks, n);
    const hot = !dead && marks[cur][n] >= 3;
    for (const o of order) {
      grid += o === 'n'
        ? `<div class="num ${dead ? 'dead' : hot ? 'hot' : ''}" data-n="${n}">${n}</div>`
        : `<div class="cell ${o === cur ? 'curcol' : ''} ${marks[o][n] >= 3 ? (dead ? 'deadc' : 'closed') : ''}" data-p="${o}" data-n="${n}">${targets(marks[o][n])}</div>`;
    }
  }

  const full = darts.length >= 3 || winner >= 0;
  const slots = [0, 1, 2].map((i) => {
    const d = darts[i];
    if (!d) return '<div class="slot">–</div>';
    return `<div class="slot f ${d.n === 0 ? 'miss' : ''} ${d.m === 3 ? 't3' : ''}">${label(d)}${d.gain.length ? `<i>+${d.gain[0][1]}</i>` : ''}</div>`;
  }).join('');
  const num = (n: number) => `<button data-a="num" data-v="${n}" ${full || (n === 25 && ui.mod === 3) ? 'disabled' : ''}>${n}</button>`;
  const dis = (b: boolean) => (b ? 'disabled' : '');
  // Décale les animations en boucle pour qu'elles ne repartent pas de zéro à chaque rendu.
  const phase = Math.round(performance.now() % 2400);

  app().innerHTML = `<header>
    <button class="icon" data-a="menu" aria-label="Menu">${icons.menu}</button>
    <h1>CRICKET<small>${cfg.mode === 'cut' ? 'Cut-throat' : 'Classique'}${serie}</small></h1>
    ${setup.trash ? `<button class="icon roast-btn" data-a="roastmenu" aria-label="Se moquer">🔥</button>` : ''}
    <button class="icon ${setup.sound ? '' : 'off'}" data-a="snd" data-v="${setup.sound ? 0 : 1}" aria-label="Son">${setup.sound ? icons.sound : icons.mute}</button>
    <button class="icon" data-a="undo" aria-label="Annuler" ${dis(!game.events.length)}>${icons.undo}</button>
    <button class="icon" data-a="redo" aria-label="Rétablir" ${dis(!game.redo.length)}>${icons.redo}</button>
  </header>
  <div class="board${N > 4 ? ' dense' : ''}" style="grid-template-columns:${cols};--n:${N};--d:-${phase}ms">${grid}</div>
  <div class="turn"><div class="who">${esc(cfg.players[cur])}</div>${slots}</div>
  <div class="pad">
    ${num(20)}${num(19)}${num(18)}${num(17)}
    ${num(16)}${num(15)}${num(25)}<button class="miss" data-a="miss" ${dis(full)}>Raté</button>
    <button class="mod ${ui.mod === 2 ? 'on' : ''}" data-a="mod" data-v="2" ${dis(full)}>Double</button>
    <button class="mod ${ui.mod === 3 ? 'on' : ''}" data-a="mod" data-v="3" ${dis(full)}>Triple</button>
    <button class="miss" data-a="back" aria-label="Effacer la dernière fléchette" ${dis(!(darts.length && winner < 0))}>«</button>
    <button class="enter ${darts.length >= 3 && winner < 0 ? 'go' : ''}" data-a="enter" ${dis(winner >= 0)}>Entrée</button>
  </div>`;

  if (winner >= 0 && !ui.layer && ui.winTimer === undefined) {
    const wait = winFx(st);
    ui.winTimer = window.setTimeout(() => {
      ui.winTimer = undefined;
      const now = state();
      if (now.winner >= 0 && !ui.layer && inGame()) showShame(now);
    }, wait);
  }
}

export function openLayer(id: string, html: string) {
  ui.layer = id;
  $('#layer').innerHTML = `<div class="veil" data-a="${id === 'win' || id === 'shame' ? '' : 'close'}"><div class="sheet">${html}</div></div>`;
}

export function closeLayer() {
  ui.layer = null;
  $('#layer').innerHTML = '';
}

/** Hall of Shame, avant le classement. Rien à montrer : on passe directement au classement. */
function showShame(st: GameState) {
  const cfg = game.cfg!;
  ui.shame = shameRows(cfg, game.events, st);
  if (!ui.shame.length) return showWin(st);
  openLayer('shame', `<h2>Hall of Shame</h2>
    <div class="shame">${ui.shame.map((r) => `<div class="srow"><i>${r.emoji}</i><div><small>${esc(r.title)}</small><b>${esc(r.who)}</b><span>${esc(r.detail)}</span></div></div>`).join('')}</div>
    <button class="pri" data-a="shameNext">Voir le classement</button>`);
}

export function showWin(st: GameState) {
  const cfg = game.cfg!;
  const wins = seriesWins(cfg.players.length, game.history, st.winner);
  const serie = game.history.length
    ? `<p class="serie">${cfg.players.map((p, i) => `<span class="${i === st.winner ? 'w' : ''}">${esc(p)} <b>${wins[i]}</b></span>`).join('')}</p>`
    : '';
  openLayer('win', `<h2>${esc(cfg.players[st.winner])} gagne !</h2>${serie}
    <div class="rank">${ranking(st, cfg.mode).map((i) => `<div><span>${esc(cfg.players[i])}</span><span>${st.scores[i]}</span></div>`).join('')}</div>
    <button class="pri" data-a="rematch">Revanche</button>
    <button data-a="newgame">Nouvelle partie</button>
    <button data-a="undo">Annuler la dernière fléchette</button>`);
}

export const openMenu = () =>
  openLayer('menu', `<h2>Menu</h2>
    <h3>Trash talk</h3>
    <div class="seg">${TRASH_LABELS.map((t, i) => `<button data-a="trash" data-v="${i}" class="${setup.trash === i ? 'on' : ''}">${t}</button>`).join('')}</div>
    <button data-a="drinks" data-v="${setup.drinks ? 0 : 1}">Tournées et shots : ${setup.drinks ? 'oui' : 'non'}</button>
    <button data-a="rules">Règles et récompenses</button>
    <button data-a="rematch">Recommencer avec les mêmes joueurs</button>
    <button data-a="newgame">Nouvelle partie (changer les joueurs)</button>
    <button data-a="close">Fermer</button>`);

export const openRules = () =>
  openLayer('rules', `<h2>Règles</h2>
    <p>On joue sur le 20, 19, 18, 17, 16, 15 et le bull (25). Simple = 1 marque, double = 2, triple = 3. Le bull simple vaut 1 marque, le bull central 2.</p>
    <p>Chaque marque allume un feu. Quand les 3 feux sont allumés (en vert), le numéro est fermé.</p>
    <p><b>Cut-throat :</b> sur un numéro que vous avez fermé, chaque marque en plus donne sa valeur en points à chaque adversaire qui ne l'a pas encore fermé. Le premier qui ferme tout avec le score le plus bas (ou égal) gagne.</p>
    <p><b>Classique :</b> les points vont à vous, et il faut le score le plus haut.</p>
    <p>Un numéro fermé par tout le monde passe en rouge : il ne rapporte plus rien. Un numéro en jaune est un numéro où le joueur actuel peut marquer.</p>
    <p><b>Récompenses du tour :</b> 5 à 9 marks (marques utiles en 3 fléchettes), White Horse (3 triples sur 3 numéros différents), Three in a bed (3 triples sur le même numéro), Hat trick (3 bulls).</p>
    <button data-a="close">OK</button>`);

/** Feuille « se moquer » : qui parle, qui prendre pour cible, et avec quoi. */
export function openRoast() {
  const cfg = game.cfg!;
  const { from, to } = ui.roast;
  const chips = (action: string, sel: number, skip?: number) =>
    `<div class="chips">${cfg.players.map((p, i) => (i === skip ? '' : `<button data-a="${action}" data-v="${i}" class="${i === sel ? 'on' : ''}">${esc(p)}</button>`)).join('')}</div>`;
  openLayer('roast', `<h2>Balance-lui</h2>
    <h3>Qui parle ?</h3>${chips('rfrom', from)}
    <h3>Qui prend ?</h3>${chips('rto', to, from)}
    <div class="taunts">${taunts.map((t) => `<button data-a="roast" data-v="${t.key}"><i>${t.emoji}</i>${t.label}</button>`).join('')}</div>
    <div class="custom"><input id="custom" maxlength="80" placeholder="Ta propre insulte…" value="${esc(ui.roast.text)}" autocomplete="off"><button class="pri" data-a="roastcustom">Envoyer</button></div>
    <button data-a="close">Fermer</button>`);
  const input = $<HTMLInputElement>('#custom');
  input.addEventListener('input', () => (ui.roast.text = input.value));
}
