import { animeBolt, later, lines, mkEl, sfx, shards, slash, zSlash } from '../core/util.js';
import { SFX } from '../audio/sfx.js';
import { ARROWS } from '../data.js';
import { el } from '../dom.js';
import { bossPt, has, replay, S } from '../state.js';
import { floatNum, hitBoss } from '../combat/hit.js';
import { busyNote, canAct, handsBusy, needs } from '../combat/moves.js';
import { rndArrow } from './common.js';
import { closeMini, MINI, miniBar, openMini } from './popup.js';
import { endStance, STANCE, startStance } from './stance.js';

// ---- sword: four quick directions; finish fast for a lightning finisher ----
export const SLASH_CUT = [10, 14], SLASH_FIN = [30, 62], SLASH_TIME = 2, SLASH_FAST = 1, SLASH_FAST_MULT = 1.4;
export const DUMMY_SVG = `<svg viewBox="0 0 80 80" fill="none" stroke="#1d1a4a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M24 26L15 5L34 18Z" fill="#b8b3ff"/><path d="M56 26L65 5L46 18Z" fill="#b8b3ff"/><circle cx="40" cy="45" r="27" fill="#efeeff"/><path d="M25 38L36 43M55 38L44 43" stroke-width="3.5"/><circle cx="32" cy="48" r="3.2" fill="#1d1a4a"/><circle cx="48" cy="48" r="3.2" fill="#1d1a4a"/><path d="M31 60Q40 54 49 60L45 63L40 59L35 63Z" fill="#ff5fa8"/></svg>`;
export function startSlash() {
  if (!canAct() || !needs('slash', 'ดาบ')) return;
  if (S.slashCd > 0) return;
  if (handsBusy()) { busyNote(); return; }
  const keys = []; for (let i = 0; i < 4; i++) keys.push(rndArrow(keys[i - 1]));
  const box = openMini('slash', 'ดาบ · ฟันสี่ทิศ', 'F', 'กด W A S D ตามลำดับ · จบใน 1 วิได้ท่าปิดสายฟ้า แรงขึ้น 40%');
  startStance('slash', { keys, i: 0, time: SLASH_TIME, row: box.appendChild(mkEl('div', 'arrows big')) });
  paintSlashKeys(); el.slash.value = 0; SFX.charge();
}
export function paintSlashKeys() {
  const st = S.stance?.type === 'slash' ? S.stance : null;
  el.slashArrows.innerHTML = '';
  if (!st) { el.slashArrows.append(mkEl('span', 'idle', 'กด F ตั้งท่า')); return; }
  for (const row of [el.slashArrows, st.row]) {
    row.innerHTML = '';
    st.keys.forEach((k, i) => row.append(mkEl('kbd', i < st.i ? 'ok' : i === st.i ? 'now' : '', ARROWS[k])));
  }
}
const SLASH_ANG = { KeyD: -0.15, KeyA: Math.PI + 0.15, KeyW: -Math.PI / 2 + 0.2, KeyS: Math.PI / 2 - 0.2 };
STANCE.slash = {
  key(st, code) {
    if (!ARROWS[code]) return;
    if (code !== st.keys[st.i]) { floatNum('ฟันผิดทิศ!', 'note'); SFX.miss(); MINI.hint.textContent = 'ฟันผิดทิศ! เสียท่า'; replay(st.row, 'no'); endStance(); return; }
    st.i++;
    const up = has('slashUp') ? 1 : 0, c = bossPt(), ang = SLASH_ANG[code];
    slash(c.x, c.y, { len: 280, ang, thick: 16, life: 0.32 });
    lines(c.x, c.y, { n: 5, dir: ang + Math.PI, len: 60, spread: 40, life: 0.25 });
    SFX.slash(0.45 + st.i * 0.12);
    el.slash.value = st.i * 25; paintSlashKeys();
    hitBoss(SLASH_CUT[up], { src: 'slash' });
    if (st.i >= 4) {
      const used = SLASH_TIME - st.time, fast = used <= SLASH_FAST, fin = Math.round(SLASH_FIN[up] * (fast ? SLASH_FAST_MULT : 1));
      MINI.hint.textContent = fast ? `ฟันสายฟ้า! ${used.toFixed(2)} วิ · ท่าปิด ${fin}` : `ฟันสี่ทิศ! ${used.toFixed(2)} วิ · ท่าปิด ${fin}`;
      later(90, () => {
        zSlash(c.x, c.y, 280, 84, { life: 0.32 }); shards(c.x, c.y, { n: fast ? 18 : 12, speed: 300 });
        if (fast) animeBolt(c.x - 160, c.y - 200, c.x, c.y, { width: 14, color: 'pink', life: 0.3 });
        sfx('shakin', c.x + 70, c.y - 160, { size: fast ? 180 : 150, life: 0.7 }); SFX.slash(1);
        hitBoss(fin, { heavy: true, crit: true, src: 'slash' });
        floatNum(fast ? 'ฟันสายฟ้า!' : 'ฟันสี่ทิศ!', 'heal');
      });
      endStance();
    }
  },
  step(st, dt) { st.time -= dt; miniBar(st.time / SLASH_TIME); if (st.time <= 0) { floatNum('ช้าไป!', 'note'); MINI.hint.textContent = 'ช้าไป!'; endStance(); } },
  end(st, cancel) { S.slashCd = 0.35; closeMini('slash', cancel ? 0 : 340); later(240, () => { if (!S.stance) { el.slash.value = 0; paintSlashKeys(); } }); },
};
export function releaseSlash() { if (S.stance) endStance(true); }
