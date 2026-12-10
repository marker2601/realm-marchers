// True inside the installed iOS app (Capacitor), false in a browser or as a home-screen web app.
export const isNativeApp = () => !!globalThis.Capacitor?.isNativePlatform?.();
