import { placeRank } from '../../../scoring/scoreboard.js';

/** Anything faster than this is physiologically implausible and treated as anticipation (a false start). */
export const MIN_HUMAN_MS = 80;
const DEFAULT_RTT = 120;
const SLACK_MS = 40;

/**
 * Fair reaction time from the server's authoritative clock.
 *
 * The server knows when it sent GO (goAt) and when the tap arrived (receivedAt). That elapsed time includes the
 * network round trip, which would punish players on slower Wi-Fi. The phone also reports its own measurement
 * (time from showing green to the tap). We accept the phone's number only inside the window the server can
 * verify: it can never be larger than what the server saw, and never smaller than server time minus the measured
 * round trip (plus a small slack). A tampered client therefore cannot claim a faster time than the network allows.
 */
export function reactionTime(goAt: number, receivedAt: number, clientMs: unknown, rttMs: number | null): number {
  const serverElapsed = Math.max(0, receivedAt - goAt);
  const rtt = Math.min(1000, Math.max(0, rttMs ?? DEFAULT_RTT));
  const lower = Math.max(0, serverElapsed - rtt - SLACK_MS);
  const claimed = typeof clientMs === 'number' && Number.isFinite(clientMs) ? clientMs : serverElapsed - rtt / 2;
  return Math.round(Math.min(serverElapsed, Math.max(lower, claimed)));
}

/** Fastest valid reaction gets 1000, slowest valid gets 200, linear in between by place. Ties share points. */
export function roundPoints<T>(valid: T[], time: (t: T) => number): Map<T, { points: number; place: number }> {
  const ranked = placeRank(valid, time);
  const n = ranked.length;
  const out = new Map<T, { points: number; place: number }>();
  for (const { item, place } of ranked) {
    const points = n <= 1 ? 1000 : Math.round(1000 - ((place - 1) * 800) / (n - 1));
    out.set(item, { points, place });
  }
  return out;
}
