// The battle screen: canvas world + DOM HUD. Returns a cleanup function.
import { BALANCE as B } from '../config/balance.js';
import { SKILLS } from '../config/skills.js';
import { REALMS, CAVERN } from '../config/realms.js';
import { createBattle, stepBattle, spawnPlayerUnit, castSkill, setMerge, addBonusMana, summarize, finish, FIXED_DT } from '../battle/battle.js';
import { campaignBattleOpts, dungeonBattleOpts, dungeonReward, LEVELS, levelStars, progressIndex } from '../core/economy.js';
import { applyBattleResult, allowedSpeeds } from '../core/actions.js';
import { speedOffer } from './screens/shop.js';
import { eventBattleOpts, eventAt, eventScore, finishEvent } from '../core/events.js';
import { submitScore } from '../platform/leaderboard.js';
import { computeView, renderBackground, drawBattle } from '../render/scene.js';
import { createFx, fxHandle, fxUpdate, fxDraw } from '../render/fx.js';
import { drawPortrait, clearSpriteCache } from '../render/draw.js';
import { fmt } from '../core/format.js';
import { h, icon, modal, toast } from './ui.js';
import { sfx } from '../platform/sfx.js';
import { haptic } from '../platform/haptics.js';
import { showRewarded, adsAvailable } from '../platform/ads.js';

export function startBattle(root, app, params = {}) {
  const st = app.state;
  const seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0;
  const opts =
    params.mode === 'dungeon' ? dungeonBattleOpts(st, seed, params.stage) : params.mode === 'event' ? eventBattleOpts(st, seed) : campaignBattleOpts(st, seed, params.level ?? st.stage);
  const b = createBattle(opts);
  const fx = createFx();
  const isDungeon = opts.mode === 'dungeon';
  const isEvent = opts.mode === 'event';
  const ev = isEvent ? eventAt() : null;
  const realm = isDungeon ? CAVERN : REALMS[opts.scene];
  app.battle = b; // inspectable from the console while testing

  let speed = allowedSpeeds(st).includes(st.settings.speed) ? st.settings.speed : 1;
  let paused = false;
  let ended = false;
  let destroyed = false;
  let endTimer = 0;
  let raf = 0;
  let last = performance.now();
  let acc = 0;
  let view = null;
  let bg = null;
  let dpr = 1;

  // ---------- DOM ----------
  const canvas = h('canvas', { class: 'battle-canvas', 'aria-label': 'Battlefield' });
  const ctx = canvas.getContext('2d');

  const goldEl = h('span', { class: 'hud-gold-val' }, '0');
  const waveEl = h('div', { class: 'hud-wave' }, isDungeon ? `Crystal Caverns · Stage ${opts.stage}` : isEvent ? `${ev.type.glyph} ${ev.type.name} · ${realm.name}` : `${realm.name} · Level ${opts.stage}/${LEVELS}`);
  const bannerEl = h('div', { class: 'hud-banner' });
  const speedBtn = h('button', { class: 'hud-btn', 'aria-label': 'Battle speed', onClick: () => toggleSpeed() }, `x${speed}`);
  const pauseBtn = h('button', { class: 'hud-btn', 'aria-label': 'Pause', onClick: () => openPause() }, icon('pause'));

  const top = h(
    'div',
    { class: 'hud-top' },
    h('div', { class: 'hud-left' }, pauseBtn, speedBtn),
    h('div', { class: 'hud-center' }, waveEl),
    h('div', { class: 'hud-right' }, isDungeon ? h('span', { class: 'hud-kills' }) : isEvent ? h('span', { class: 'hud-gold hud-score' }, '★', goldEl) : h('span', { class: 'hud-gold' }, icon('gold'), goldEl)),
  );

  const manaVal = h('span', { class: 'mana-val' }, '0');
  const manaFill = h('div', { class: 'mana-fill' });
  const manaBox = h('div', { class: 'mana-box', title: 'Mana' }, icon('mana'), manaVal, h('div', { class: 'mana-bar' }, manaFill));

  const unitBtns = b.player.roster.map((def, i) => {
    const pc = h('canvas', { class: 'card-portrait', 'aria-hidden': 'true' });
    const fill = h('div', { class: 'card-fill' });
    const btn = h(
      'button',
      {
        class: `unit-card${def.unlocked ? '' : ' locked'}`,
        'aria-label': `Summon ${def.name}, ${def.cost} mana`,
        onPointerdown: (e) => {
          e.preventDefault();
          trySpawn(i);
        },
      },
      fill,
      pc,
      h('span', { class: 'card-name' }, def.name),
      def.unlocked ? h('span', { class: 'card-cost' }, icon('mana'), String(def.cost)) : h('span', { class: 'card-cost' }, icon('lock'), 'Locked'),
      h('span', { class: 'card-key' }, String(i + 1)),
    );
    requestAnimationFrame(() => drawPortrait(pc, def));
    return { btn, fill, def };
  });

  const skillBtns = b.skills.map((s, i) => {
    const def = SKILLS[s.id];
    const ring = h('div', { class: 'skill-cd' });
    const btn = h(
      'button',
      {
        class: 'skill-btn',
        style: { '--c': def.color },
        'aria-label': `Cast ${def.name}`,
        title: def.name,
        onPointerdown: (e) => {
          e.preventDefault();
          tryCast(i);
        },
      },
      h('span', { class: 'skill-glyph' }, def.glyph),
      ring,
      h('span', { class: 'card-key' }, 'QWE'[i]),
    );
    return { btn, ring };
  });

  const mergeBtn = h(
    'button',
    { class: `merge-btn ${b.player.mergeOn ? 'on' : ''}`, 'aria-pressed': String(b.player.mergeOn), onClick: () => toggleMerge() },
    icon('merge'),
    h('span', null, b.player.mergeOn ? 'Merge ON' : 'Merge OFF'),
  );
  const bonusBtn = h('button', { class: 'bonus-btn', onClick: () => bonusMana() }, icon('mana'), `+${B.battleBonus.mana}`);

  const bottom = h(
    'div',
    { class: 'hud-bottom' },
    manaBox,
    h('div', { class: 'unit-cards' }, unitBtns.map((u) => u.btn)),
    h('div', { class: 'hud-side' }, mergeBtn, adsAvailable() ? bonusBtn : null),
    skillBtns.length ? h('div', { class: 'skills' }, skillBtns.map((s) => s.btn)) : null,
  );

  const screen = h('div', { class: 'battle-screen' }, canvas, top, bannerEl, bottom);
  root.replaceChildren(screen);

  // ---------- actions ----------
  function trySpawn(i) {
    const def = b.player.roster[i];
    if (!def.unlocked) {
      toast('Unlock this unit in Upgrades');
      sfx('error');
      return;
    }
    if (spawnPlayerUnit(b, i)) {
      sfx('spawn');
      haptic('light');
    } else sfx('error');
  }

  function tryCast(i) {
    if (castSkill(b, i)) {
      sfx('skill');
      haptic('medium');
    } else sfx('error');
  }

  function toggleMerge() {
    setMerge(b, !b.player.mergeOn);
    st.settings.mergeOn = b.player.mergeOn;
    app.save();
    mergeBtn.classList.toggle('on', b.player.mergeOn);
    mergeBtn.setAttribute('aria-pressed', String(b.player.mergeOn));
    mergeBtn.querySelector('span:last-child').textContent = b.player.mergeOn ? 'Merge ON' : 'Merge OFF';
    sfx('click');
  }

  function toggleSpeed() {
    const allowed = allowedSpeeds(st);
    if (allowed.length < 2) {
      paused = true;
      speedOffer(app, () => {
        paused = false;
        last = performance.now();
        if (allowedSpeeds(st).length > 1) toggleSpeed();
      });
      return;
    }
    speed = allowed[(allowed.indexOf(speed) + 1) % allowed.length];
    st.settings.speed = speed;
    app.save();
    speedBtn.textContent = `x${speed}`;
    speedBtn.classList.toggle('fast', speed > 1);
    sfx('click');
  }

  async function bonusMana() {
    if (b.bonusUsed || b.over) return;
    paused = true;
    const ok = await showRewarded('battle_mana');
    paused = false;
    last = performance.now();
    if (ok && addBonusMana(b, B.battleBonus.mana)) {
      sfx('coin');
      bonusBtn.disabled = true;
    }
  }

  function openPause() {
    if (ended) return;
    paused = true;
    modal({
      title: 'Paused',
      dismissable: false,
      body: h(
        'div',
        null,
        h('p', null, 'Tips: tap unit cards to summon. Two identical units that touch merge into a stronger one.'),
        h('p', { class: 'muted' }, 'Keys: 1-3 summon, Q/W/E skills, M merge, F speed, Space pause.'),
      ),
      buttons: [
        {
          label: 'Retreat',
          kind: 'ghost',
          onClick: () => {
            paused = false;
            finish(b, 'lose', 'retreat');
          },
        },
        {
          label: 'Resume',
          kind: 'primary',
          onClick: () => {
            paused = false;
            last = performance.now();
          },
        },
      ],
    });
  }

  function onKey(e) {
    if (e.repeat || document.querySelector('.overlay')) return;
    const k = e.key.toLowerCase();
    if (k >= '1' && k <= '3') trySpawn(Number(k) - 1);
    else if ('qwe'.includes(k) && k.length === 1) tryCast('qwe'.indexOf(k));
    else if (k === 'm') toggleMerge();
    else if (k === 'f') toggleSpeed();
    else if (k === ' ' || k === 'escape' || k === 'p') {
      e.preventDefault();
      openPause();
    }
  }
  window.addEventListener('keydown', onKey);

  // ---------- layout ----------
  function resize() {
    const r = screen.getBoundingClientRect();
    dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    const topH = top.getBoundingClientRect().height + 6;
    const botH = bottom.getBoundingClientRect().height + 4;
    view = computeView(r.width, r.height, { top: topH, bottom: botH });
    bg = renderBackground(r.width, r.height, view, opts.scene, dpr);
  }
  const ro = new ResizeObserver(() => resize());
  ro.observe(screen);
  resize();

  // ---------- events -> fx, sound, HUD ----------
  let bannerTimer = 0;
  function banner(text, cls = '') {
    bannerEl.textContent = text;
    bannerEl.className = `hud-banner show ${cls}`;
    bannerTimer = 1.6;
  }

  function handleEvents() {
    for (const e of b.events) {
      fxHandle(fx, e);
      switch (e.type) {
        case 'hit':
          sfx('hit');
          break;
        case 'shoot':
          if (e.side === 0) sfx('shoot');
          break;
        case 'death':
          sfx('death');
          break;
        case 'gold':
          sfx('coin');
          break;
        case 'merge':
          if (e.side === 0) {
            sfx('merge');
            haptic('medium');
          }
          break;
        case 'keepHit':
          if (e.side === 0) sfx('keep');
          break;
        case 'spawn':
          if (e.guardian) {
            banner('Realm Guardian!', 'final');
            sfx('wave');
            haptic('heavy');
          }
          break;
        case 'wave':
          if (!isDungeon) {
            banner(e.final && !isEvent ? 'Final wave!' : `Wave ${e.n}`, e.final && !isEvent ? 'final' : '');
            sfx('wave');
          }
          break;
        case 'end':
          onEnd();
          break;
        default:
          break;
      }
    }
    b.events.length = 0;
  }

  // ---------- HUD refresh ----------
  let hudT = 0;
  function updateHud(dt) {
    hudT -= dt;
    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) bannerEl.classList.remove('show');
    }
    if (hudT > 0) return;
    hudT = 0.05;
    const P = b.player;
    manaVal.textContent = String(Math.floor(P.mana));
    manaFill.style.width = `${(P.mana / P.manaMax) * 100}%`;
    for (const u of unitBtns) {
      if (!u.def.unlocked) continue;
      const f = Math.min(1, P.mana / u.def.cost);
      u.fill.style.height = `${(1 - f) * 100}%`;
      u.btn.classList.toggle('ready', f >= 1);
    }
    skillBtns.forEach((s, i) => {
      const sk = b.skills[i];
      const f = sk.cd / sk.max;
      s.ring.style.setProperty('--p', `${f * 360}deg`);
      s.btn.classList.toggle('ready', sk.cd <= 0);
    });
    if (isDungeon) top.querySelector('.hud-kills').textContent = `Defeated ${Math.min(b.kills, b.killTarget)} / ${b.killTarget}`;
    else if (isEvent) goldEl.textContent = fmt(eventScore(b.eventType, { kills: b.kills, merges: b.merges, dealt: b.dealt, result: null }));
    else goldEl.textContent = fmt(b.gold);
    const left = Math.max(0, b.timeLimit - b.t);
    waveEl.dataset.time = left < 30 ? `${Math.ceil(left)}s left` : '';
  }

  // ---------- end ----------
  function onEnd() {
    if (ended) return;
    ended = true;
    sfx(b.result === 'win' ? 'win' : 'lose');
    haptic(b.result === 'win' ? 'medium' : 'heavy');
    banner(b.result === 'win' ? 'Victory!' : b.reason === 'time' ? 'Time up' : b.reason === 'retreat' ? 'Retreated' : 'Defeat', b.result);
    endTimer = setTimeout(showResults, 1300);
  }

  function showResults() {
    if (destroyed) return;
    const sum = summarize(b);
    if (isEvent) return showEventResults(sum);
    const win = sum.result === 'win';
    let claimed = false;
    const claim = (mult) => {
      if (claimed) return;
      claimed = true;
      applyBattleResult(st, sum, mult);
      app.save();
      if (!isDungeon && sum.result === 'win') submitScore('stars', Object.values(st.stars).reduce((a, n) => a + n, 0) + 18 * (progressIndex(st)));
    };
    const lines = [];
    if (isDungeon) {
      lines.push(win ? h('p', { class: 'big-reward' }, icon('crystal'), `+${dungeonReward(sum.stage)} crystals`) : h('p', null, 'The critters held the cavern. No key was used.'));
    } else {
      if (win) {
        const n = levelStars(sum.keepLeft);
        lines.push(h('p', { class: 'result-stars', 'aria-label': `${n} of 3 stars` }, [0, 1, 2].map((i) => h('span', { class: i < n ? '' : 'off' }, '★'))));
        if (sum.stage >= st.stage) lines.push(h('p', { class: 'unlock-note' }, sum.stage < LEVELS ? `Level ${sum.stage + 1} unlocked!` : 'Realm cleared! The Portal is open.'));
      }
      lines.push(h('p', { class: 'big-reward' }, icon('gold'), `+${fmt(sum.gold)} gold`));
      if (win && sum.winGold) lines.push(h('p', { class: 'muted' }, `Includes victory bonus ${fmt(sum.winGold)}.`));
      if (!win && sum.lossGold) lines.push(h('p', { class: 'muted' }, `Includes ${fmt(sum.lossGold)} for holding out.`));
      if (!win) lines.push(h('p', null, 'Losing still pays. Spend your gold in Upgrades and try again.'));
    }
    lines.push(h('p', { class: 'muted' }, `Defeated ${sum.kills} · merges ${sum.merges} · summoned ${sum.spawns}${sum.skillsUsed ? ` · skills ${sum.skillsUsed}` : ''}`));
    const buttons = [
      {
        label: 'Continue',
        kind: win && !isDungeon && adsAvailable() ? 'ghost' : 'primary',
        onClick: () => {
          claim(1);
          app.go(isDungeon ? 'dungeon' : 'home');
        },
      },
    ];
    if (!isDungeon && sum.gold > 0 && adsAvailable()) {
      buttons.push({
        label: `Collect x${B.battleBonus.collectMult}`,
        kind: 'primary',
        icon: 'play',
        close: false,
        onClick: async () => {
          const ok = await showRewarded('collect_x3');
          if (ok) {
            claim(B.battleBonus.collectMult);
            toast(`+${fmt(sum.gold * B.battleBonus.collectMult)} gold`);
            sfx('coin');
          } else claim(1);
          document.querySelector('.results')?.closest('.overlay')?.remove();
          app.go('home');
        },
      });
    }
    modal({
      title: win ? 'Victory!' : 'Defeat',
      className: `results ${win ? 'win' : 'lose'}`,
      dismissable: false,
      body: h('div', null, lines),
      buttons,
    });
  }

  function showEventResults(sum) {
    const res = finishEvent(st, sum);
    app.save();
    submitScore('event', res.best);
    modal({
      title: `${ev.type.glyph} ${ev.type.name}`,
      className: 'results win',
      dismissable: false,
      body: h(
        'div',
        null,
        h('p', { class: 'big-reward' }, `${fmt(res.score)} points`),
        h('p', { class: res.newBest ? 'unlock-note' : 'muted' }, res.newBest ? 'New best score!' : `Best this event: ${fmt(res.best)}`),
        res.rewards.length ? h('p', null, h('strong', null, 'Milestone rewards: '), res.rewards.join(', ')) : null,
        h('p', { class: 'muted' }, `Defeated ${sum.kills} · merges ${sum.merges}${sum.dealt ? ` · damage ${fmt(sum.dealt)}` : ''}`),
      ),
      buttons: [{ label: 'Continue', kind: 'primary', onClick: () => app.go('events') }],
    });
  }

  // ---------- loop ----------
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!paused && !document.querySelector('.overlay:not(.results-host)')) {
      acc += dt * speed;
      let steps = 0;
      while (acc >= FIXED_DT && steps < 20) {
        stepBattle(b, FIXED_DT);
        acc -= FIXED_DT;
        steps++;
      }
      if (steps === 20) acc = 0;
      fxUpdate(fx, dt * speed);
    } else if (ended) {
      fxUpdate(fx, dt);
    }
    handleEvents();
    updateHud(dt);
    if (view && bg) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.save();
      if (fx.shake > 0) ctx.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 4);
      drawBattle(ctx, view, b, bg, now / 1000);
      fxDraw(ctx, fx, view);
      ctx.restore();
    }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  function onVis() {
    if (document.hidden && !ended && !paused) openPause();
  }
  document.addEventListener('visibilitychange', onVis);

  if (!isDungeon && st.stats.battles === 0) {
    setTimeout(() => toast('Tap a unit card to summon. Twins that touch merge!'), 600);
  }

  return () => {
    destroyed = true;
    clearSpriteCache();
    clearTimeout(endTimer);
    app.battle = null;
    cancelAnimationFrame(raf);
    ro.disconnect();
    window.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onVis);
  };
}
