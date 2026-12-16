import { setSoundEnabled, snd, unlockAudio } from './audio/sfx.ts';
import { dartFx, startFx, turnFx, type DartFx } from './fx/effects.ts';
import { initParticles } from './fx/particles.ts';
import { initScreens } from './fx/screens.ts';
import { award, isDead, turnSummary } from './game/rules.ts';
import * as store from './state/store.ts';
import { game, setup } from './state/store.ts';
import { cancelWinTimer, closeLayer, openMenu, openRules, render, ui } from './ui/render.ts';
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
  store.push({ t: 'e' });
  ui.mod = 1;
  buzz(25);
  afterRender = () => turnFx(next, summary);
}

function shuffleNames() {
  const names = store.playerNames();
  for (let i = names.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [names[i], names[j]] = [names[j], names[i]];
  }
  names.forEach((name, i) => (setup.names[i] = name));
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
  undo: () => (cancelWinTimer(), store.undo(), closeLayer(), true),
  redo: () => (store.redo(), true),
  menu: () => (openMenu(), false),
  rules: () => (openRules(), false),
  rematch: () => (cancelWinTimer(), store.restart(), (ui.mod = 1), closeLayer(), true),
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
