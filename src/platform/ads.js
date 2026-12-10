// Rewarded-ad adapter. The game only calls showRewarded(); it resolves true when the reward should be granted.
// Browser build: a short placeholder break, no real ads.
// iOS build: set globalThis.RealmAds = { showRewarded(placement) => Promise<boolean> } from native code
// (for example with @capacitor-community/admob) and the game uses it with no other changes. See docs/IOS.md.
import { h, modal } from '../ui/ui.js';
import { isNativeApp } from './native.js';

const hasProvider = () => !!(globalThis.RealmAds && typeof globalThis.RealmAds.showRewarded === 'function');
let adFree = false;

// After buying "Ad-free rewards", every ad reward is granted at once with no video.
export function setAdFree(on) {
  adFree = !!on;
}

// The App Store build shows no ad buttons until a real ad provider is wired in (Apple rejects placeholder ads).
export const adsAvailable = () => adFree || hasProvider() || !isNativeApp();

export async function showRewarded(placement) {
  if (adFree) return true;
  const native = globalThis.RealmAds;
  if (native && typeof native.showRewarded === 'function') {
    try {
      return !!(await native.showRewarded(placement));
    } catch {
      return false;
    }
  }
  return mockRewarded(placement);
}

function mockRewarded() {
  return new Promise((resolve) => {
    let left = 2;
    let done = false;
    const count = h('div', { class: 'ad-count' }, String(left));
    const m = modal({
      title: 'Bonus break',
      dismissable: false,
      className: 'ad-mock',
      body: h(
        'div',
        null,
        h('p', null, 'In the store version a short optional video plays here.'),
        h('p', { class: 'muted' }, 'This build has no ads: the bonus is free.'),
        count,
      ),
      buttons: [
        {
          label: 'Skip',
          kind: 'ghost',
          onClick: () => {
            if (!done) {
              done = true;
              clearInterval(timer);
              resolve(false);
            }
          },
        },
      ],
    });
    const timer = setInterval(() => {
      left -= 1;
      count.textContent = left > 0 ? String(left) : '✓';
      if (left <= 0 && !done) {
        done = true;
        clearInterval(timer);
        setTimeout(() => {
          m.close();
          resolve(true);
        }, 250);
      }
    }, 700);
  });
}
