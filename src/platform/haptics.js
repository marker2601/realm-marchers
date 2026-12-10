// Uses the Capacitor Haptics plugin inside the iOS app, the Vibration API elsewhere, and does nothing if neither exists.
export function haptic(kind = 'light') {
  try {
    const H = globalThis.Capacitor?.Plugins?.Haptics;
    if (H) {
      H.impact({ style: kind === 'heavy' ? 'HEAVY' : kind === 'medium' ? 'MEDIUM' : 'LIGHT' });
      return;
    }
    const activated = navigator.userActivation ? navigator.userActivation.hasBeenActive : true;
    if (navigator.vibrate && activated) navigator.vibrate(kind === 'heavy' ? 30 : kind === 'medium' ? 16 : 8);
  } catch {
    /* haptics are optional */
  }
}
