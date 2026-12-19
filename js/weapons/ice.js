import { at, kira, mkEl, puff, rnd, sfx, shards } from '../core/util.js';
import { SFX } from '../audio/sfx.js';
import { el } from '../dom.js';
import { bossPt, held, log, replay, S } from '../state.js';
import { floatNum } from '../combat/hit.js';
import { busyNote, canAct, handsBusy, needs } from '../combat/moves.js';
import { FREEZE } from './common.js';
import { closeMini, MINI, miniBar, openMini } from './popup.js';
import { endStance, STANCE, startStance } from './stance.js';
import { breakCast } from '../boss/gimmicks.js';
import { heroAct } from '../hero/hero.js';

// ---- ice staff: steer it under the snowflakes, dodge the embers ----
const FLAKE = '<svg viewBox="-10 -10 20 20"><path d="M0-9V9M-7.8-4.5L7.8 4.5M-7.8 4.5L7.8-4.5M-2.5-7L0-4.5L2.5-7M-2.5 7L0 4.5L2.5 7" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle r="2.6" fill="#8fe3ff"/></svg>';
export function doFreeze() {
  if (!canAct() || !needs('freeze', 'คทาน้ำแข็ง')) return;
  if (S.freezeCd > 0 || S.frozenT > 0) { floatNum(`คทาพักอีก ${Math.ceil(S.freezeCd)} วิ`, 'note'); SFX.nope(); return; }
  if (handsBusy()) { busyNote(); return; }
  const box = openMini('freeze', 'คทาน้ำแข็ง · เก็บเกล็ดหิมะ', 'V', 'ค้าง A / D เลื่อนคทารับเกล็ดหิมะ · หลบลูกไฟ ไม่งั้นละลาย');
  const sky = mkEl('div', 'snowbox'), wand = mkEl('i', 'catcher'), cnt = mkEl('b', 'snowcnt', 'เก็บได้ 0 · แช่แข็ง 1.0 วิ');
  sky.append(wand); box.append(sky, cnt);
  const items = []; let t = 0.15, x = 0.5;
  while (t < FREEZE.time - FREEZE.fall) {
    x = Math.max(0.08, Math.min(0.92, x + rnd(-0.48, 0.48)));
    items.push({ at: t, x, kind: items.length > 1 && Math.random() < 0.24 ? 'ember' : 'flake', y: 0, state: 'wait', n: null });
    t += rnd(0.2, 0.3);
  }
  startStance('freeze', { x: 0.5, items, clock: 0, time: FREEZE.time, got: 0, missed: 0, burnt: 0, flakes: items.filter((o) => o.kind === 'flake').length, sky, wand, cnt });
  SFX.charge();
}
const freezeDur = (st) => Math.min(4, 1 + st.got * 0.5);
STANCE.freeze = {
  key() {},   // steering reads the held A / D keys every frame
  step(st, dt) {
    st.clock += dt; st.time -= dt; miniBar(st.time / FREEZE.time);
    const dir = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0);
    st.x = Math.max(FREEZE.w / 2, Math.min(1 - FREEZE.w / 2, st.x + dir * FREEZE.speed * dt));
    st.wand.style.left = `${st.x * 100}%`; st.wand.classList.toggle('mv', !!dir);
    for (const o of st.items) {
      if (o.state === 'wait' && st.clock >= o.at) {
        o.state = 'fall'; o.n = mkEl('i', o.kind); o.n.style.left = `${o.x * 100}%`;
        if (o.kind === 'flake') o.n.innerHTML = FLAKE;
        st.sky.append(o.n);
      }
      if (o.state !== 'fall') continue;
      o.y += dt / FREEZE.fall; o.n.style.top = `${o.y * 100}%`;
      if (o.y >= 0.82 && o.y <= 0.98 && Math.abs(o.x - st.x) <= FREEZE.w / 2 + 0.045) {
        o.state = 'got'; o.n.remove();
        const p = at(st.wand);
        if (o.kind === 'flake') { st.got++; SFX.note(1046 + st.got * 90); kira(p.x, p.y - 12, { r: 9 }); replay(st.wand, 'got'); }
        else { st.burnt++; st.got = Math.max(0, st.got - 1); SFX.fizzle(); puff(p.x, p.y, { n: 3, size: 10 }); replay(st.wand, 'burn'); MINI.hint.textContent = 'โดนลูกไฟ! ละลายไป 1'; }
        st.cnt.textContent = `เก็บได้ ${st.got} · แช่แข็ง ${freezeDur(st).toFixed(1)} วิ`;
      } else if (o.y > 1.04) { o.state = 'gone'; o.n.remove(); if (o.kind === 'flake') st.missed++; }
    }
    if (st.time <= 0) endStance();
  },
  end(st, cancel) {
    closeMini('freeze', cancel ? 0 : 500);
    if (cancel) return;
    const dur = freezeDur(st), perfect = !st.missed && !st.burnt && st.got >= 4;
    S.frozenT = dur; S.freezeMult = perfect ? FREEZE.perfectMult : FREEZE.mult; S.freezeCd = FREEZE.cd;
    el.boss.classList.add('frozen');
    const c = bossPt();
    shards(c.x, c.y, { n: 16, speed: 300 }); kira(c.x - 100, c.y - 90, { r: 18 }); kira(c.x + 110, c.y - 40, { r: 14 });
    sfx('kira', c.x + 60, c.y - 170, { size: 120, life: 0.7 });
    SFX.freeze(); heroAct('freeze');
    if (S.cast) breakCast('น้ำแข็ง');
    MINI.hint.textContent = perfect ? 'เก็บครบ! แช่แข็งสนิท' : `แช่แข็ง ${dur.toFixed(1)} วิ`;
    log(perfect ? `แช่แข็งสนิท! ${dur.toFixed(1)} วิ โดนแรงขึ้น 45%` : `แช่แข็ง ${dur.toFixed(1)} วิ (เก็บได้ ${st.got}/${st.flakes})`);
    floatNum(perfect ? 'แช่แข็งสนิท!' : `แช่แข็ง ${dur.toFixed(1)} วิ`, 'heal');
  },
};
