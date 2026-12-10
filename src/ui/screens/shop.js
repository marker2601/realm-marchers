// Shop: free rewards, permanent boosts, the starter pack, crystal packs, gold for crystals, restore purchases.
import { BALANCE as B } from '../../config/balance.js';
import { fmt } from '../../core/format.js';
import { buyGoldPack, goldPackAmount, grantAdCrystals, grantProduct, ownsProduct, grantSpeedBoost, allowedSpeeds, PERMANENT_PRODUCTS } from '../../core/actions.js';
import { h, icon, toast, modal } from '../ui.js';
import { sfx } from '../../platform/sfx.js';
import { haptic } from '../../platform/haptics.js';
import { showRewarded, adsAvailable, setAdFree } from '../../platform/ads.js';
import { purchase, restore, isDemoStore, storeAvailable, priceOf } from '../../platform/iap.js';

const S = () => B.shop;

// Buy a product through the store, grant it, save and refresh. Shared with the battle screen.
export async function buy(app, id, title, price) {
  if (!(await purchase(id, title, priceOf(id, price)))) return false;
  if (!grantProduct(app.state, id)) {
    toast('Already owned');
    return false;
  }
  if (id === S().noAds.id) setAdFree(true);
  sfx('win');
  haptic('medium');
  toast(`${title} added`);
  app.save();
  app.refresh();
  return true;
}

export async function restorePurchases(app) {
  const ids = await restore();
  let n = 0;
  for (const id of ids) if (PERMANENT_PRODUCTS().includes(id) && grantProduct(app.state, id)) n++;
  setAdFree(app.state.shop.noAds);
  app.save();
  if (n && !document.querySelector('.settings')) app.refresh();
  toast(isDemoStore() ? 'Nothing to restore in the web version' : n ? `Restored ${n} purchase${n > 1 ? 's' : ''}` : 'Everything is already restored');
}

function timeLeft(ms) {
  const m = Math.max(0, Math.round(ms / 60000));
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
}

// Offer for faster battles, shown when x1.5 / x2 are locked.
export function speedOffer(app, onDone) {
  const s = app.state;
  const store = storeAvailable();
  const ads = adsAvailable();
  const m = modal({
    title: 'Faster battles',
    body: h(
      'div',
      { class: 'offer' },
      h('p', null, 'Play battles at x1.5 or x2 speed.'),
      ads
        ? h(
            'button',
            {
              class: 'btn primary wide',
              onClick: async () => {
                m.close();
                if (await showRewarded('speed_boost')) {
                  grantSpeedBoost(s);
                  app.save();
                  sfx('coin');
                  toast(`x2 speed unlocked for ${B.shop.boostHours} hours`);
                }
                onDone?.();
              },
            },
            icon('play'),
            `Watch an ad: x2 for ${B.shop.boostHours} hours`,
          )
        : null,
      store
        ? h(
            'div',
            { class: 'offer-row' },
            ownsProduct(s, S().speed15.id)
              ? null
              : h('button', { class: 'btn wide', onClick: async () => { m.close(); await buy(app, S().speed15.id, 'Speed x1.5 forever', S().speed15.price); onDone?.(); } }, 'x1.5 forever', h('span', { class: 'cost' }, priceOf(S().speed15.id, S().speed15.price))),
            h('button', { class: 'btn primary wide', onClick: async () => { m.close(); await buy(app, S().speed2.id, 'Speed x2 forever', S().speed2.price); onDone?.(); } }, 'x2 forever', h('span', { class: 'cost' }, priceOf(S().speed2.id, S().speed2.price))),
          )
        : null,
    ),
    buttons: [{ label: 'Not now', kind: 'ghost', onClick: () => onDone?.() }],
  });
  return m;
}

export function renderShop(el, app) {
  const s = app.state;
  const store = storeAvailable();
  const ads = adsAvailable();
  const demo = isDemoStore() && store;
  const now = Date.now();
  const boostLeft = s.shop.boostUntil - now;

  const item = (cls, glyph, title, sub, button) => h('div', { class: `shop-item ${cls}` }, glyph, h('strong', null, title), h('span', { class: 'muted small' }, sub), button);
  const paidBtn = (id, title, price, owned) =>
    h('button', { class: `btn ${owned ? 'poor' : 'primary'}`, disabled: owned, onClick: () => buy(app, id, title, price) }, owned ? 'Owned' : priceOf(id, price));

  // Free
  const free = [];
  if (ads) {
    free.push(
      item(
        'free',
        icon('crystal', 'ico big'),
        `${B.shop.adCrystals} free crystals`,
        `${s.shop.adsLeft} left today`,
        h(
          'button',
          {
            class: `btn primary${s.shop.adsLeft > 0 ? '' : ' poor'}`,
            onClick: async () => {
              if (s.shop.adsLeft < 1) return toast('Come back tomorrow');
              if (await showRewarded('shop_crystals')) {
                toast(`+${grantAdCrystals(s)} crystals`);
                sfx('coin');
                app.save();
                app.refresh();
              }
            },
          },
          icon('play'),
          s.shop.noAds ? 'Claim' : 'Watch',
        ),
      ),
    );
    free.push(
      item(
        'free',
        h('span', { class: 'glyph-big' }, '⏩'),
        `x2 speed for ${B.shop.boostHours} hours`,
        boostLeft > 0 ? `Active: ${timeLeft(boostLeft)} left` : 'x1.5 and x2 battle speed',
        h(
          'button',
          {
            class: 'btn primary',
            onClick: async () => {
              if (await showRewarded('speed_boost')) {
                grantSpeedBoost(s);
                toast(`x2 speed for ${B.shop.boostHours} more hours`);
                sfx('coin');
                app.save();
                app.refresh();
              }
            },
          },
          icon('play'),
          boostLeft > 0 ? 'Extend' : s.shop.noAds ? 'Claim' : 'Watch',
        ),
      ),
    );
  }

  // Forever boosts
  const forever = store
    ? [
        item('paid', h('span', { class: 'glyph-big' }, '⏩'), 'Speed x1.5 forever', 'Every battle, no ads', paidBtn(S().speed15.id, 'Speed x1.5 forever', S().speed15.price, ownsProduct(s, S().speed15.id))),
        item('paid hot', h('span', { class: 'glyph-big' }, '⚡'), 'Speed x2 forever', 'Includes x1.5', paidBtn(S().speed2.id, 'Speed x2 forever', S().speed2.price, ownsProduct(s, S().speed2.id))),
        item('paid', icon('gold', 'ico big'), 'Gold Charm', `x${B.shop.goldCharm.mult} gold from every battle, forever`, paidBtn(S().goldCharm.id, 'Gold Charm', S().goldCharm.price, s.shop.goldCharm)),
        item('paid', h('span', { class: 'glyph-big' }, '🎁'), 'Ad-free rewards', 'Every ad reward instantly, no videos', paidBtn(S().noAds.id, 'Ad-free rewards', S().noAds.price, s.shop.noAds)),
      ]
    : [];

  const starter =
    store && !s.shop.starter
      ? h(
          'div',
          { class: 'starter' },
          h('div', { class: 'starter-text' }, h('strong', null, 'Starter Pack · one time only'), h('span', null, `${S().starter.crystals} crystals · ${S().starter.scrolls} scrolls · ${S().starter.gearChests} Gear Chests`)),
          paidBtn(S().starter.id, 'Starter Pack', S().starter.price, false),
        )
      : null;

  const crystals = store
    ? S().crystalPacks.map((p) =>
        item(
          `paid${p.tag ? ' hot' : ''}`,
          icon('crystal', 'ico big'),
          `${fmt(p.crystals)} crystals`,
          p.tag || 'Crystal pack',
          h('button', { class: 'btn primary', onClick: () => buy(app, p.id, `${fmt(p.crystals)} crystals`, p.price) }, priceOf(p.id, p.price)),
        ),
      )
    : [];

  const goldItem = (which, title) =>
    item(
      '',
      icon('gold', 'ico big'),
      `${fmt(goldPackAmount(s, which))} gold`,
      title,
      h(
        'button',
        {
          class: `btn${s.crystals >= B.shop[which].crystals ? ' primary' : ' poor'}`,
          onClick: () => {
            const g = buyGoldPack(s, which);
            if (!g) {
              toast('Not enough crystals');
              sfx('error');
              return;
            }
            sfx('buy');
            toast(`+${fmt(g)} gold`);
            app.save();
            app.refresh();
          },
        },
        h('span', { class: 'cost' }, icon('crystal'), String(B.shop[which].crystals)),
      ),
    );

  const section = (title, items) => (items.length ? [h('h3', { class: 'shop-h' }, title), h('div', { class: 'shop-grid' }, items)] : []);
  const speeds = allowedSpeeds(s, now);
  el.replaceChildren(
    h(
      'div',
      { class: 'shop' },
      h(
        'div',
        { class: 'section-head' },
        h('h2', null, 'Shop'),
        speeds.length > 1 ? h('span', { class: 'tag' }, `Battle speed up to x${speeds[speeds.length - 1]}`) : null,
        demo ? h('span', { class: 'demo-note' }, 'Demo build: purchases are free and nothing is charged') : null,
      ),
      starter,
      ...section('Free', free),
      ...section('Forever boosts', forever),
      ...section('Crystals', crystals),
      ...section('Gold for crystals', [goldItem('goldSmall', `About ${B.shop.goldSmall.battles} wins of gold`), goldItem('goldBig', `About ${B.shop.goldBig.battles} wins of gold`)]),
      store ? h('button', { class: 'btn ghost small restore', onClick: () => restorePurchases(app) }, 'Restore purchases') : null,
    ),
  );
}

