import { at, burst, kira, later, mkEl, puff, rnd, ticks } from '../core/util.js';
import { SFX } from '../audio/sfx.js';
import { bossPt, log, replay, S } from '../state.js';
import { floatNum, hitBoss } from '../combat/hit.js';
import { busyNote, canAct, handsBusy, needs } from '../combat/moves.js';
import { GUN } from './common.js';
import { closeMini, MINI, miniBar, openMini } from './popup.js';
import { endStance, STANCE, startStance } from './stance.js';
import { heroAct } from '../hero/hero.js';

// ---- machine gun: a target range, aim with WASD, every bullet counts ----
export function startGun() {
  if (!canAct() || !needs('gun', 'ปืนกล')) return;
  if (S.gunCd > 0) { floatNum(`บรรจุกระสุนอีก ${S.gunCd.toFixed(1)} วิ`, 'note'); SFX.nope(); return; }
  if (handsBusy()) { busyNote(); return; }
  const box = openMini('gun', 'ปืนกล · เป้าซ้อมยิง', 'Q', 'W A S D เลื่อนศูนย์เล็ง · Q หรือ Space ยิง · ห้ามยิงเพื่อนร่วมงาน');
  const grid = mkEl('div', 'tgrid'), ammo = mkEl('div', 'ammo');
  const cells = Array.from({ length: 9 }, () => grid.appendChild(mkEl('div', 'cell')));
  for (let i = 0; i < GUN.ammo; i++) ammo.append(mkEl('i'));
  box.append(grid, ammo);
  startStance('gun', { cur: 4, ammo: GUN.ammo, time: GUN.time, spawn: 0.05, tg: [], hits: 0, shots: 0, cells, ammoEl: ammo });
  paintGun(S.stance); SFX.clank();
}
function spawnTarget(st) {
  // never right under the sight, so every target asks you to move
  const free = st.cells.map((_, i) => i).filter((i) => i !== st.cur && !st.tg.some((t) => t.i === i));
  if (!free.length) return;
  const i = free[Math.floor(rnd(0, free.length))], r = Math.random();
  const kind = r < 0.17 ? 'gold' : r < 0.36 && !st.tg.some((t) => t.kind === 'bad') ? 'bad' : 'pink';
  const life = { gold: 0.75, bad: 1.2, pink: 1.05 }[kind];
  const n = mkEl('i', `tg ${kind}`); if (kind === 'bad') n.textContent = 'เพื่อน';
  st.cells[i].append(n);
  st.tg.push({ i, kind, life, n });
}
function paintGun(st) {
  st.cells.forEach((c, i) => c.classList.toggle('cur', i === st.cur));
  [...st.ammoEl.children].forEach((b, i) => b.classList.toggle('used', i >= st.ammo));
}
const GRID_MOVE = { KeyW: [-1, 0], KeyS: [1, 0], KeyA: [0, -1], KeyD: [0, 1] };
STANCE.gun = {
  key(st, code) {
    const mv = GRID_MOVE[code];
    if (mv) {
      const r = Math.floor(st.cur / 3) + mv[0], c = st.cur % 3 + mv[1];
      if (r >= 0 && r < 3 && c >= 0 && c < 3) { st.cur = r * 3 + c; SFX.tick(st.cur); paintGun(st); }
      return;
    }
    if (code !== 'KeyQ' && code !== 'Space' && code !== 'KeyJ') return;
    if (st.ammo <= 0) return;
    st.ammo--; st.shots++; SFX.gun(); heroAct('gun');
    const cell = st.cells[st.cur], p = at(cell), t = st.tg.find((x) => x.i === st.cur);
    replay(cell, 'shot');
    if (!t) puff(p.x, p.y, { n: 1, size: 8, life: 0.3 });
    else {
      st.tg = st.tg.filter((x) => x !== t); t.n.classList.add('down'); later(200, () => t.n.remove());
      if (t.kind === 'bad') {
        st.ammo = Math.max(0, st.ammo - 2); SFX.nope(); puff(p.x, p.y, { n: 4, size: 12 });
        floatNum('ยิงโดนเพื่อน! เสียกระสุน 2', 'note'); MINI.hint.textContent = 'อุ๊ย! ยิงโดนเพื่อน เสียกระสุน 2 นัด';
      } else {
        const gold = t.kind === 'gold', c = bossPt(), bx = c.x + rnd(-80, 80), by = c.y + rnd(-100, 40);
        st.hits++;
        burst(p.x, p.y, { r: gold ? 46 : 32, life: 0.22 }); ticks(p.x, p.y, { n: 5, r: 16, len: 12, life: 0.25 });
        if (gold) kira(p.x + 20, p.y - 16, { r: 10 });
        later(50, () => { ticks(bx, by, { n: 4, r: 14, len: 10, life: 0.22 }); hitBoss(gold ? GUN.gold : GUN.hit, { src: 'gun', crit: gold }); });
      }
    }
    paintGun(st);
    if (st.ammo <= 0) later(240, () => { if (S.stance === st) endStance(); });
  },
  step(st, dt) {
    st.time -= dt; miniBar(st.time / GUN.time);
    st.spawn -= dt;
    if (st.spawn <= 0 && st.tg.length < 3) { spawnTarget(st); st.spawn = rnd(0.2, 0.34); }
    for (const t of [...st.tg]) {
      t.life -= dt; t.n.classList.toggle('fade', t.life < 0.3);
      if (t.life <= 0) { st.tg = st.tg.filter((x) => x !== t); t.n.remove(); }
    }
    if (st.time <= 0) endStance();
  },
  end(st, cancel) {
    S.gunCd = cancel ? GUN.cd / 2 : GUN.cd;
    MINI.hint.textContent = `ยิงโดน ${st.hits} จาก ${st.shots} นัด`;
    closeMini('gun', cancel ? 0 : 600);
    if (!cancel) log(`ปืนกล: ยิงโดน ${st.hits} จาก ${st.shots} นัด`);
  },
};
