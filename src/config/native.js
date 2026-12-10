// Settings for the installed iPhone app only (ignored in the browser).
// Before App Store release, replace the AdMob test IDs with your own from admob.google.com:
//   1. rewardedId below (your rewarded ad unit ID)
//   2. GADApplicationIdentifier in ios/App/App/Info.plist (your AdMob app ID)
// and set testing to false. Google's test IDs always show test ads and never pay.
export const NATIVE = {
  admob: {
    enabled: true,
    testing: true,
    rewardedId: 'ca-app-pub-3940256099942544/1712485313', // Google's public test rewarded unit (iOS)
  },
};
