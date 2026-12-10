// In-app purchase adapter. The game calls purchase(), restore() and priceOf(); nothing else knows about stores.
// Browser build: a demo confirmation, no money moves.
// iOS build: native code sets globalThis.RealmStore = {
//   purchase(productId) => Promise<boolean>, restore() => Promise<string[]>, prices?() => Promise<{ [id]: '$0.99' }>
// } (see src/platform/native-store.js) and the game uses it with no other changes.
import { h, modal } from '../ui/ui.js';
import { isNativeApp } from './native.js';

const localPrices = {};

export function isDemoStore() {
  return !(globalThis.RealmStore && typeof globalThis.RealmStore.purchase === 'function');
}

// The App Store build hides purchases until StoreKit is wired in (Apple rejects demo purchase flows).
export const storeAvailable = () => !isDemoStore() || !isNativeApp();

// Price to show: the store's localized price when known, otherwise the default from balance.js.
export const priceOf = (id, fallback) => localPrices[id] || fallback;

export async function loadPrices() {
  try {
    const p = await globalThis.RealmStore?.prices?.();
    if (p && typeof p === 'object') Object.assign(localPrices, p);
  } catch {
    // keep the defaults
  }
}

export async function purchase(productId, label, price) {
  if (!isDemoStore()) {
    try {
      return !!(await globalThis.RealmStore.purchase(productId));
    } catch {
      return false;
    }
  }
  return new Promise((resolve) => {
    modal({
      title: 'Demo purchase',
      className: 'iap-mock',
      body: h(
        'div',
        null,
        h('p', null, h('strong', null, label), ` (store price ${price})`),
        h('p', { class: 'muted' }, 'This is a demo build: nothing is charged and the item is granted for free.'),
      ),
      buttons: [
        { label: 'Cancel', kind: 'ghost', onClick: () => resolve(false) },
        { label: 'Grant (demo)', kind: 'primary', onClick: () => resolve(true) },
      ],
    });
  });
}

// Product IDs the player already owns (forever items), for "Restore purchases".
export async function restore() {
  if (isDemoStore()) return [];
  try {
    const ids = await globalThis.RealmStore.restore?.();
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
}
