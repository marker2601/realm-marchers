// Leaderboards. The iOS app uses Game Center through globalThis.RealmGameCenter (see native-ios.js);
// the browser version keeps your best scores on the device only.
// Board IDs must match the leaderboards created in App Store Connect (docs/APP_STORE.md).
export const BOARDS = {
  event: 'rm_event_score', // recurring: resets every 3 days with each event
  stars: 'rm_total_stars', // all-time: total stars earned
};

const gc = () => globalThis.RealmGameCenter;

export const leaderboardsAvailable = () => !!gc();

export async function signInGameCenter() {
  try {
    return !!(await gc()?.signIn?.());
  } catch {
    return false;
  }
}

export async function submitScore(board, score) {
  try {
    await gc()?.submitScore?.(BOARDS[board], Math.max(0, Math.floor(score)));
  } catch {
    // offline or signed out: Game Center retries on its own next time
  }
}

export async function showLeaderboard(board) {
  try {
    await gc()?.showLeaderboard?.(BOARDS[board]);
  } catch {
    // nothing to show
  }
}
