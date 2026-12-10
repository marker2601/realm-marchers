// Events: the current 3-day event, tries, milestones, leaderboard and what comes next.
import { REALMS } from '../../config/realms.js';
import { EVENT_MILESTONES, EVENT_RULES } from '../../config/events.js';
import { fmt } from '../../core/format.js';
import { eventAt, ensureEvent, triesLeft, useTry, buyExtraTry, adExtraTry, milestoneRewardText, upcomingEvents } from '../../core/events.js';
import { h, icon, toast, progressBar } from '../ui.js';
import { sfx, unlockAudio } from '../../platform/sfx.js';
import { showRewarded, adsAvailable } from '../../platform/ads.js';
import { leaderboardsAvailable, showLeaderboard, signInGameCenter } from '../../platform/leaderboard.js';

function left(ms) {
  const m = Math.max(0, Math.floor(ms / 60000));
  const d = Math.floor(m / 1440);
  const hrs = Math.floor((m % 1440) / 60);
  return d ? `${d}d ${hrs}h` : `${hrs}h ${m % 60}m`;
}

const dateLabel = (t) => new Date(t).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

export function renderEvents(el, app) {
  const s = app.state;
  if (ensureEvent(s)) app.save();
  const now = Date.now();
  const ev = eventAt(now);
  const realm = REALMS[ev.realm];
  const tries = triesLeft(s);
  const next = EVENT_MILESTONES.find((m) => s.event.best < m.score);

  const play = h(
    'button',
    {
      class: `btn primary huge${tries ? '' : ' poor'}`,
      onClick: () => {
        unlockAudio();
        if (!useTry(s)) {
          sfx('error');
          toast('No tries left today');
          return;
        }
        sfx('click');
        app.save();
        app.go('battle', { mode: 'event' });
      },
    },
    icon('sword'),
    tries ? `Play · ${tries} ${tries === 1 ? 'try' : 'tries'} left today` : 'No tries left today',
  );

  const more = h(
    'div',
    { class: 'pull-row' },
    adsAvailable() && !s.event.adTry
      ? h(
          'button',
          {
            class: 'btn',
            onClick: async () => {
              if (await showRewarded('event_try')) {
                adExtraTry(s);
                sfx('coin');
                app.save();
                app.refresh();
              }
            },
          },
          icon('play'),
          '+1 try',
        )
      : null,
    h(
      'button',
      {
        class: `btn${s.crystals >= EVENT_RULES.extraTryCrystals ? '' : ' poor'}`,
        onClick: () => {
          if (!buyExtraTry(s)) {
            sfx('error');
            toast('Not enough crystals');
            return;
          }
          sfx('buy');
          app.save();
          app.refresh();
        },
      },
      '+1 try',
      h('span', { class: 'cost' }, icon('crystal'), String(EVENT_RULES.extraTryCrystals)),
    ),
  );

  const board = leaderboardsAvailable()
    ? h(
        'button',
        {
          class: 'btn ghost',
          onClick: async () => {
            await signInGameCenter();
            showLeaderboard('event');
          },
        },
        '🏆 Leaderboard',
      )
    : h('p', { class: 'muted small' }, '🏆 Global leaderboards are in the iPhone app (Game Center). Your best score is saved here.');

  const milestones = h(
    'div',
    { class: 'milestones' },
    EVENT_MILESTONES.map((m, i) => {
      const got = s.event.claimed.includes(i);
      return h(
        'div',
        { class: `milestone${got ? ' got' : ''}` },
        h('strong', null, fmt(m.score)),
        h('span', null, milestoneRewardText(m)),
        h('span', { class: 'tick' }, got ? '✓' : ''),
      );
    }),
  );

  const upcoming = upcomingEvents(now, 2).map((u) =>
    h('div', { class: 'upcoming' }, h('span', { class: 'glyph-big' }, u.type.glyph), h('div', null, h('strong', null, u.type.name), h('span', { class: 'muted small' }, `${REALMS[u.realm].name} · starts ${dateLabel(u.start)}`))),
  );

  el.replaceChildren(
    h(
      'div',
      { class: 'events' },
      h(
        'div',
        { class: 'event-hero' },
        h('div', { class: 'event-glyph' }, ev.type.glyph),
        h(
          'div',
          { class: 'event-text' },
          h('span', { class: 'tag' }, `Event · ends in ${left(ev.end - now)}`),
          h('h2', null, ev.type.name),
          h('p', null, `${ev.type.rules} Fought in ${realm.name} with its units at level ${EVENT_RULES.unitLevel}; your cards and gear help too.`),
          h('p', { class: 'muted small' }, `Scoring: ${ev.type.scoring}`),
        ),
        h('div', { class: 'event-best' }, h('span', { class: 'muted small' }, 'Your best'), h('strong', null, fmt(s.event.best))),
      ),
      play,
      more,
      h('h3', { class: 'shop-h' }, 'Milestones'),
      next ? h('div', { class: 'next-ms' }, progressBar(s.event.best / next.score, 'gold'), h('span', { class: 'muted small' }, `${fmt(next.score - s.event.best)} more points for ${milestoneRewardText(next)}`)) : h('p', { class: 'unlock-note' }, 'All milestones reached!'),
      milestones,
      board,
      h('h3', { class: 'shop-h' }, 'Coming next'),
      h('div', { class: 'upcoming-list' }, upcoming),
    ),
  );
}
