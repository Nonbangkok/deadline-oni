import { S, stageDef } from '../state.js';

// ---- stances: while one is open the keys belong to it ----
export const STANCE = {};
// the boss is "due" once its clock reaches the warning; a minigame opened before that makes it wait
const GRACE = 1.2;
const bossDue = () => S.warned || S.ultPending || S.clock >= S.period - (stageDef().warn || 2) - 0.05;
export const bossWaits = () => (S.stance && !S.stance.late && S.stance.type !== 'ult') || S.graceT > 0;
export function startStance(type, st) { S.stance = Object.assign({ type, t: 0, late: bossDue() }, st); }
export function endStance(cancel) {
  const st = S.stance; if (!st) return; S.stance = null;
  if (!st.late && st.type !== 'ult' && S.mode === 'fight') S.graceT = GRACE;
  STANCE[st.type].end?.(st, cancel);
}
