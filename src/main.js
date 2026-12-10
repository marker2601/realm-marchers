// Boot, screen router, settings and the debug panel.
import { loadState, saveState, safeStorage, defaultState, SAVE_KEY } from './core/state.js';
import { ensureDaily } from './core/daily.js';
import { portalCost } from './core/economy.js';
import { doPortal } from './core/actions.js';
import { REALMS } from './config/realms.js';
import { renderShell } from './ui/shell.js';
import { startBattle } from './ui/battleScreen.js';
import { renderHome } from './ui/screens/home.js';
import { renderUpgrades } from './ui/screens/upgrades.js';
import { renderCards, renderSkills, showOdds } from './ui/screens/collection.js';
import { renderDungeon, renderTasks, renderShop } from './ui/screens/daily.js';
import { h, modal, toast, closeAllModals } from './ui/ui.js';
import { setSound, unlockAudio, sfx } from './platform/sfx.js';
import { isDemoStore, storeAvailable } from './platform/iap.js';

const SCREENS = {
  home: renderHome,
  upgrades: renderUpgrades,
  cards: renderCards,
  skills: renderSkills,
  dungeon: renderDungeon,
  tasks: renderTasks,
  shop: renderShop,
};

const root = document.getElementById('app');
const storage = safeStorage();
const params = new URLSearchParams(location.search);

const app = {
  state: loadState(storage),
  debug: params.has('debug'),
  screen: 'home',
  cleanup: null,
  save() {
    saveState(app.state, storage);
  },
  go(screen, opts) {
    closeAllModals();
    if (app.cleanup) {
      app.cleanup();
      app.cleanup = null;
    }
    if (ensureDaily(app.state)) app.save();
    app.screen = screen;
    if (screen === 'battle') {
      app.cleanup = startBattle(root, app, opts);
      return;
    }
    const content = renderShell(root, app, screen);
    (SCREENS[screen] || renderHome)(content, app);
    if (app.debug) content.append(debugPanel());
  },
  refresh() {
    if (app.screen === 'battle') return;
    const scroll = document.getElementById('content')?.scrollTop ?? 0;
    app.go(app.screen);
    const c = document.getElementById('content');
    if (c) c.scrollTop = scroll;
  },
  openSettings,
  showIntro,
};

function openSettings() {
  const s = app.state;
  const sound = h('input', { type: 'checkbox', id: 'opt-sound', checked: s.settings.sound });
  sound.addEventListener('change', () => {
    s.settings.sound = sound.checked;
    setSound(sound.checked);
    if (sound.checked) {
      unlockAudio();
      sfx('click');
    }
    app.save();
  });
  modal({
    title: 'Settings',
    body: h(
      'div',
      { class: 'settings' },
      h('label', { class: 'switch-row', for: 'opt-sound' }, sound, h('span', null, 'Sound effects')),
      h('p', { class: 'muted small' }, `Battles won ${s.stats.wins} · portals ${s.stats.portals} · merges ${s.stats.merges}`),
      h('button', { class: 'btn ghost small', onClick: showOdds }, 'Card and skill odds'),
      h('button', { class: 'btn ghost small', onClick: showIntro }, 'How to play'),
      h('button', { class: 'btn danger small', onClick: confirmReset }, 'Reset progress'),
      h(
        'p',
        { class: 'muted small' },
        'Realm Marchers (working title). All characters, art and sound are generated in code for this game. ',
        isDemoStore() && storeAvailable() ? 'Demo build: purchases and ads are placeholders and nothing is charged.' : '',
      ),
    ),
    buttons: [{ label: 'Done', kind: 'primary' }],
  });
}

function confirmReset() {
  modal({
    title: 'Reset all progress?',
    body: h('p', null, 'This deletes your realms, gold, cards, skills and crystals on this device. It cannot be undone.'),
    buttons: [
      { label: 'Keep my progress', kind: 'primary' },
      {
        label: 'Delete everything',
        kind: 'danger',
        onClick: () => {
          storage.removeItem(SAVE_KEY);
          app.state = defaultState();
          ensureDaily(app.state);
          app.save();
          app.go('home');
          toast('Progress reset');
        },
      },
    ],
  });
}

function showIntro() {
  if (app.state.seenIntro && !document.querySelector('.settings')) return;
  closeAllModals();
  app.state.seenIntro = true;
  app.save();
  modal({
    title: 'Welcome, Marcher!',
    className: 'intro',
    body: h(
      'ol',
      { class: 'intro-steps' },
      h('li', null, h('strong', null, 'Summon. '), 'Mana fills on its own. Tap a unit card to send that unit down the lane. Destroy the enemy keep to win.'),
      h('li', null, h('strong', null, 'Merge. '), 'Two identical units that touch become one stronger unit (★, then ★★). Toggle merging off when you want more bodies instead.'),
      h('li', null, h('strong', null, 'Upgrade. '), 'Every battle pays gold, even a loss. Level up units, the Mana Well and your keep.'),
      h('li', null, h('strong', null, 'Portal. '), 'Save gold to open the Portal to the next realm. Gold and upgrades reset, but you gain scrolls, crystals and stronger units.'),
      h('li', null, h('strong', null, 'Cycle. '), 'After six realms a new cycle starts, tougher each time. Cards and skills stay with you forever.'),
    ),
    buttons: [{ label: "Let's march", kind: 'primary', onClick: unlockAudio }],
  });
}

function debugPanel() {
  const s = app.state;
  const act = (label, fn) =>
    h(
      'button',
      {
        class: 'btn small ghost',
        onClick: () => {
          fn();
          app.save();
          app.refresh();
        },
      },
      label,
    );
  return h(
    'div',
    { class: 'debug' },
    h('strong', null, 'Debug'),
    act('+ portal gold', () => (s.gold += portalCost(s.realm))),
    act('+5k crystals', () => (s.crystals += 5000)),
    act('+100 scrolls', () => (s.scrolls += 100)),
    act('stage +5', () => (s.stage += 5)),
    act('free portal', () => {
      s.gold = portalCost(s.realm);
      doPortal(s);
    }),
    act('jump to realm 6', () => {
      s.realm = REALMS.length - 1;
      s.stage = 1;
    }),
    act('+1 key', () => (s.dungeon.keys += 1)),
    act('complete tasks', () => s.daily.tasks.forEach((t) => (t.progress = t.target))),
    act('chest ready', () => (s.daily.chestReady = true)),
    act('new day', () => (s.daily.day = '')),
  );
}

// ---------- boot ----------
setSound(app.state.settings.sound);
ensureDaily(app.state);
app.save();
window.addEventListener('pointerdown', unlockAudio, { once: true });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) app.save();
});
app.go('home');
if (!app.state.seenIntro) showIntro();

if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && window.top === window) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

// Expose for debugging in the console (no secrets in here).
globalThis.realmMarchers = app;
