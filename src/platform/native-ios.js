// Connects the installed iPhone app to StoreKit (purchases), AdMob (rewarded ads) and Game Center (leaderboards).
// Loaded only inside the native app; the rest of the game talks to RealmStore / RealmAds / RealmGameCenter.
import { BALANCE as B } from '../config/balance.js';
import { NATIVE } from '../config/native.js';

const consumables = () => [...B.shop.crystalPacks.map((p) => p.id), B.shop.starter.id];
const allProducts = () => [...consumables(), B.shop.speed15.id, B.shop.speed2.id, B.shop.goldCharm.id, B.shop.noAds.id];

function setupStore(P) {
  const store = P.NativePurchases;
  if (!store) return;
  globalThis.RealmStore = {
    async purchase(productId) {
      const t = await store.purchaseProduct({ productIdentifier: productId, isConsumable: consumables().includes(productId), quantity: 1 });
      return !!t && (t.productIdentifier ?? productId) === productId;
    },
    async restore() {
      await store.restorePurchases();
      const { purchases } = await store.getPurchases({ onlyCurrentEntitlements: true });
      return (purchases || []).map((p) => p.productIdentifier);
    },
    async prices() {
      const { products } = await store.getProducts({ productIdentifiers: allProducts() });
      return Object.fromEntries((products || []).map((p) => [p.identifier, p.priceString]));
    },
  };
  // Purchases that finish outside the buy flow (Ask to Buy approvals, interrupted purchases).
  store.addListener?.('transactionUpdated', (t) => {
    if (t?.productIdentifier) globalThis.dispatchEvent(new CustomEvent('realm-purchase', { detail: t.productIdentifier }));
  });
}

async function setupAds(P) {
  const ads = P.AdMob;
  if (!ads || !NATIVE.admob.enabled) return;
  await ads.initialize({ initializeForTesting: NATIVE.admob.testing });
  try {
    // EU/UK privacy consent (Google's message, shown only where required).
    const info = await ads.requestConsentInfo();
    if (info?.isConsentFormAvailable && info.status === 'REQUIRED') await ads.showConsentForm();
  } catch {
    // no consent form configured yet
  }
  let rewarded = false;
  ads.addListener?.('onRewardedVideoAdReward', () => {
    rewarded = true;
  });
  let askedTracking = false;
  globalThis.RealmAds = {
    async showRewarded() {
      if (!askedTracking) {
        askedTracking = true;
        try {
          const { status } = await ads.trackingAuthorizationStatus();
          if (status === 'notDetermined') await ads.requestTrackingAuthorization();
        } catch {
          // older iOS or not available
        }
      }
      rewarded = false;
      await ads.prepareRewardVideoAd({ adId: NATIVE.admob.rewardedId, isTesting: NATIVE.admob.testing });
      const item = await ads.showRewardVideoAd();
      return rewarded || !!(item && item.amount > 0);
    },
  };
}

function setupGameCenter(P) {
  const gc = P.GameCenter;
  if (!gc) return;
  globalThis.RealmGameCenter = {
    signIn: async () => !!(await gc.signIn())?.authenticated,
    submitScore: (leaderboardId, score) => gc.submitScore({ leaderboardId, score }),
    showLeaderboard: (leaderboardId) => gc.showLeaderboard({ leaderboardId }),
  };
  gc.signIn().catch(() => {});
}

export async function setupNative() {
  const P = globalThis.Capacitor?.Plugins || {};
  setupStore(P);
  setupGameCenter(P);
  try {
    await setupAds(P);
  } catch {
    // ads unavailable: ad buttons stay hidden
  }
}
