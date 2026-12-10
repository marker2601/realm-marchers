// Crystal Caverns, Daily Tasks and Shop screens.
import { BALANCE as B } from '../../config/balance.js';
import { CAVERN } from '../../config/realms.js';
import { fmt } from '../../core/format.js';
import { dungeonReward, dungeonKillTarget, dungeonBattleOpts } from '../../core/economy.js';
import { autoCompleteDungeon } from '../../core/actions.js';
import { taskLabel, claimTask, claimChest } from '../../core/daily.js';
import { drawPortrait } from '../../render/draw.js';
import { h, icon, toast, progressBar, portraitCanvas } from '../ui.js';
import { sfx, unlockAudio } from '../../platform/sfx.js';

export function renderDungeon(el, app) {
  const s = app.state;
  const stage = s.dungeon.stage;
  const opts = dungeonBattleOpts(s, 1, stage);
  const cleared = stage - 1;
  el.replaceChildren(
    h(
      'div',
      { class: 'dungeon' },
      h('div', { class: 'section-head' }, h('h2', null, CAVERN.name), h('span', { class: 'keys' }, icon('key'), `${s.dungeon.keys} key${s.dungeon.keys === 1 ? '' : 's'} · refills to ${B.dungeon.keysPerDay} daily`)),
      h('p', null, 'Fixed miners against cave critters. Defeat enough critters before your camp falls. Cards and skills still help.'),
      h(
        'div',
        { class: 'roster-row' },
        opts.player.roster.map((d) => h('div', { class: 'mini' }, portraitCanvas(d, drawPortrait, 'portrait sm'), h('span', null, d.name), h('span', { class: 'cost' }, icon('mana'), String(d.cost)))),
        h('div', { class: 'vs' }, 'vs'),
        opts.enemy.roster.map((d) => h('div', { class: 'mini' }, portraitCanvas(d, drawPortrait, 'portrait sm'), h('span', null, d.name))),
      ),
      h(
        'div',
        { class: 'dungeon-actions' },
        h(
          'button',
          {
            class: `btn primary huge${s.dungeon.keys > 0 ? '' : ' poor'}`,
            onClick: () => {
              if (s.dungeon.keys < 1) {
                toast('No keys left today');
                sfx('error');
                return;
              }
              unlockAudio();
              app.go('battle', { mode: 'dungeon', stage });
            },
          },
          icon('play'),
          `Stage ${stage} · defeat ${dungeonKillTarget(stage)}`,
          h('span', { class: 'cost' }, icon('crystal'), String(dungeonReward(stage))),
        ),
        cleared >= 1
          ? h(
              'button',
              {
                class: `btn${s.dungeon.keys > 0 ? '' : ' poor'}`,
                onClick: () => {
                  const got = autoCompleteDungeon(s);
                  if (!got) {
                    toast('No keys left today');
                    sfx('error');
                    return;
                  }
                  sfx('coin');
                  toast(`Auto-complete: +${got} crystals`);
                  app.save();
                  app.refresh();
                },
              },
              `Auto-complete stage ${cleared}`,
              h('span', { class: 'cost' }, icon('crystal'), String(dungeonReward(cleared))),
            )
          : null,
        h('p', { class: 'muted small' }, 'A key is used only when you win. Auto-complete replays your best cleared stage for one key.'),
      ),
    ),
  );
}

export function renderTasks(el, app) {
  const s = app.state;
  const rows = s.daily.tasks.map((t, i) => {
    const done = t.progress >= t.target;
    return h(
      'div',
      { class: `task${t.claimed ? ' claimed' : done ? ' done' : ''}` },
      h('div', { class: 'task-text' }, h('strong', null, taskLabel(t)), progressBar(t.progress / t.target), h('span', { class: 'muted small' }, `${t.progress} / ${t.target}`)),
      t.claimed
        ? h('span', { class: 'tag' }, 'Claimed')
        : h(
            'button',
            {
              class: `btn small ${done ? 'primary' : 'poor'}`,
              onClick: () => {
                const got = claimTask(s, i);
                if (!got) {
                  sfx('error');
                  return;
                }
                sfx('coin');
                toast(`+${got} crystals`);
                app.save();
                app.refresh();
              },
            },
            'Claim',
            h('span', { class: 'cost' }, icon('crystal'), String(B.daily.reward)),
          ),
    );
  });
  const pips = Array.from({ length: B.daily.streakDays }, (_, i) => h('i', { class: `pip${i < s.daily.streak || s.daily.chestReady ? ' on' : ''}` }));
  const chest = h(
    'div',
    { class: 'streak' },
    icon('chest', 'ico big'),
    h('div', { class: 'streak-text' }, h('strong', null, 'Weekly chest'), h('span', { class: 'muted small' }, `Finish all tasks on ${B.daily.streakDays} days: ${B.daily.chest.crystals} crystals + ${B.daily.chest.scrolls} scrolls`), h('div', { class: 'pips' }, pips)),
    h(
      'button',
      {
        class: `btn ${s.daily.chestReady ? 'primary' : 'poor'}`,
        onClick: () => {
          const got = claimChest(s);
          if (!got) {
            toast(`${s.daily.streak}/${B.daily.streakDays} days so far`);
            return;
          }
          sfx('win');
          toast(`+${got.crystals} crystals, +${got.scrolls} scrolls`);
          app.save();
          app.refresh();
        },
      },
      'Open',
    ),
  );
  el.replaceChildren(h('div', { class: 'tasks' }, h('div', { class: 'section-head' }, h('h2', null, 'Daily tasks'), h('span', { class: 'muted small' }, 'New tasks every day at midnight')), h('div', { class: 'task-list' }, rows), chest));
}
