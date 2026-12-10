// In-app purchase adapter. The game only calls purchase(); it resolves true when the item should be granted.
// Browser build: a demo confirmation, no money moves.
// iOS build: set globalThis.RealmStore = { purchase(productId) => Promise<boolean> } from native code
// (StoreKit via a Capacitor purchase plugin) and the game uses it with no other changes. See docs/IOS.md.
import { h, modal } from '../ui/ui.js';
import { isNativeApp } from './native.js';

export function isDemoStore() {
  return !(globalThis.RealmStore && typeof globalThis.RealmStore.purchase === 'function');
}

// The App Store build hides purchases until StoreKit is wired in (Apple rejects demo purchase flows).
export const storeAvailable = () => !isDemoStore() || !isNativeApp();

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
