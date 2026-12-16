import { setSoundEnabled, snd, unlockAudio } from './audio/sfx.ts';
import { dartFx, electionFx, startFx, turnFx, type DartFx } from './fx/effects.ts';
import { initParticles } from './fx/particles.ts';
import { initScreens } from './fx/screens.ts';
import { award, isDead, lastElection, turnStats, turnSummary } from './game/rules.ts';
import { newTurn, roast, taunts } from './trash/talk.ts';
import * as store from './state/store.ts';
import { game, setup } from './state/store.ts';
import { cancelWinTimer, closeLayer, openMenu, openRoast, openRules, render, showWin, ui } from './ui/render.ts';
import { initToast } from './ui/toast.ts';
import { $, buzz } from './utils.ts';

initParticles($<HTMLCanvasElement>('#fx'), $('#bands'));
initScreens({ app: $('#app'), stage: $('#stage'), bands: $('#bands'), flash: $('#flash') });
initToast($('#toast'));
store.load();
setSoundEnabled(setup.sound);

/** Effet à jouer juste après le prochain rendu (il a besoin des nouvelles positions à l'écran). */
let afterRender: (() => void) | null = null;

function throwDart(n: number, m: number) {
  const before = store.state();
  const player = before.cur;
  store.push({ t: 'd', n, m });
  ui.mod = 1;
  const after = store.state();
  const dart = after.darts[after.darts.length - 1];
  if (!dart) return;
  const fx: DartFx = {
    n, m, player, dart,
    before: n ? before.marks[player][n] : 0,
    after: n ? after.marks[player][n] : 0,
    closed: n > 0 && before.marks[player][n] < 3 && after.marks[player][n] >= 3,
    dead: n > 0 && !isDead(before.marks, n) && isDead(after.marks, n),
    award: after.darts.length === 3 ? award(after.darts) : null,
    won: after.winner >= 0,
    firstBull: n === 25 && before.marks.every((mk) => mk[25] === 0),
    oldScores: before.scores,
    newScores: after.scores,
  };
  afterRender = () => dartFx(fx);
}

function endTurn() {
  const st = store.state();
  if (st.winner >= 0) return;
  const cfg = game.cfg!;
  const summary = turnSummary(cfg.players[st.cur], st.darts, cfg.mode);
  const next = cfg.players[(st.cur + 1) % st.N];
  const elected = lastElection(cfg, game.events)?.round;
  store.push({ t: 'e' });
  const election = lastElection(cfg, game.events);
  ui.mod = 1;
  buzz(25);
  const streak = turnStats(cfg, game.events).streak[st.cur];
  afterRender = () => {
    turnFx(next, summary, { who: st.cur, streak });
    newTurn();
    if (election && election.round !== elected) setTimeout(() => electionFx(election), 1800);
  };
}

function shuffleNames() {
  const names = store.playerNames();
  for (let i = names.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [names[i], names[j]] = [names[j], names[i]];
  }
  names.forEach((name, i) => (setup.names[i] = name));
}

/** Si le menu est ouvert, on le redessine pour montrer le réglage tout de suite, sans le fermer. */
function refreshMenu() {
  if (ui.layer === 'menu') openMenu();
}

/** Chaque action renvoie true si l'écran doit être redessiné. */
const actions: Record<string, (value: string, btn: HTMLElement) => boolean> = {
  count: (v) => ((setup.count = Number(v)), store.save(), true),
  mode: (v) => ((setup.mode = v as 'cut' | 'std'), store.save(), true),
  snd: (v) => {
    setup.sound = v === '1';
    setSoundEnabled(setup.sound);
    store.save();
    if (setup.sound) snd.power();
    return true;
  },
  trash: (v) => ((setup.trash = Number(v) as 0 | 1 | 2), store.save(), refreshMenu(), true),
  roastmenu: () => {
    const cur = store.state().cur;
    ui.roast = { from: cur, to: (cur + 1) % store.state().N, text: '' };
    openRoast();
    return false;
  },
  rfrom: (v) => {
    const from = Number(v);
    ui.roast.from = from;
    if (ui.roast.to === from) ui.roast.to = (from + 1) % store.state().N;
    openRoast();
    return false;
  },
  rto: (v) => ((ui.roast.to = Number(v)), openRoast(), false),
  roast: (v) => {
    const { from, to } = ui.roast;
    const t = taunts.find((x) => x.key === v) ?? taunts[0];
    closeLayer();
    afterRender = () => roast(from, to, t);
    return true;
  },
  roastcustom: () => {
    const { from, to } = ui.roast;
    const text = ui.roast.text.trim() || 'Nul !';
    closeLayer();
    afterRender = () => roast(from, to, null, text);
    return true;
  },
  shuffle: () => (shuffleNames(), store.save(), true),
  start: () => {
    const players = store.playerNames();
    store.startGame(players, setup.mode);
    ui.mod = 1;
    afterRender = () => startFx(players[0]);
    return true;
  },
  resume: () => ((game.view = 'game'), store.save(), true),
  num: (v, btn) => (!(btn as HTMLButtonElement).disabled && throwDart(Number(v), ui.mod), true),
  miss: () => (throwDart(0, 1), true),
  mod: (v) => ((ui.mod = ui.mod === Number(v) ? 1 : Number(v)), snd.hit(), true),
  back: () => (store.state().darts.length > 0 && store.undo(), true),
  enter: () => (endTurn(), true),
  undo: () => (cancelWinTimer(), newTurn(), store.undo(), closeLayer(), true),
  redo: () => (store.redo(), true),
  menu: () => (openMenu(), false),
  rules: () => (openRules(), false),
  rematch: () => {
    cancelWinTimer();
    const re = store.restart();
    ui.mod = 1;
    closeLayer();
    afterRender = () => startFx(game.cfg!.players[0], re ?? undefined);
    return true;
  },
  shameNext: () => (showWin(store.state()), false),
  drinks: (v) => ((setup.drinks = v === '1'), store.save(), refreshMenu(), true),
  newgame: () => {
    cancelWinTimer();
    closeLayer();
    if (game.cfg) {
      setup.count = game.cfg.players.length;
      game.cfg.players.forEach((p, i) => (setup.names[i] = p));
    }
    game.view = 'setup';
    store.save();
    return true;
  },
  close: () => (closeLayer(), false),
};

document.addEventListener('click', (e) => {
  const btn = (e.target as Element).closest<HTMLElement>('[data-a]');
  if (!btn) return;
  // Un clic dans la feuille du bas ne doit pas la fermer, seul le fond le fait.
  if (btn.classList.contains('veil') && e.target !== btn) return;
  unlockAudio();
  const action = actions[btn.dataset.a ?? ''];
  if (!action || !action(btn.dataset.v ?? '', btn)) return;
  render();
  if (afterRender) {
    const fx = afterRender;
    afterRender = null;
    try {
      fx();
    } catch (err) {
      console.error(err);
    }
  }
});

addEventListener('keydown', (e) => {
  const typing = (e.target as Element).tagName === 'INPUT';
  if (e.key === 'Enter' && (e.target as Element).id === 'custom') {
    e.preventDefault();
    $('[data-a=roastcustom]')?.click();
    return;
  }
  if (e.key === 'Enter' && store.inGame() && !ui.layer && !typing) {
    e.preventDefault();
    $('[data-a=enter]')?.click();
  }
});

render();

// Hors ligne + installation sur l'écran d'accueil (uniquement une fois en ligne).
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
