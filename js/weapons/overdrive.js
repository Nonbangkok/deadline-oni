import { animeBolt, at, impactRays, inkBurst, kira, later, mkEl, puff, sfx, yutaponCubes } from '../core/util.js';
import { SFX } from '../audio/sfx.js';
import { el } from '../dom.js';
import { bossPt, held, log, replay, S, shake } from '../state.js';
import { floatNum, hitBoss } from '../combat/hit.js';
import { busyNote, canAct, handsBusy, needs } from '../combat/moves.js';
import { closeMini, MINI, miniBar, openMini } from './popup.js';
import { endStance, STANCE, startStance } from './stance.js';
import { DUMMY_SVG } from './sword.js';
import { heroAct } from '../hero/hero.js';

// ---- overdrive: a four-gear drag run, shift inside the band and ram the boss ----
const GEAR = { n: 4, rise: [1.4, 1.5, 1.6, 1.7], fall: 0.95, drop: 0.42, lo: [0.62, 0.66, 0.7, 0.74], hi: 0.92, pLo: 0.8, pHi: 0.89, red: 0.95, blow: 0.38, time: 4.5, pts: { perfect: 45, good: 30, late: 16, early: 8 }, base: 40, cd: 5, stall: 3 };
const GEAR_TXT = { perfect: 'เข้าเกียร์เป๊ะ!', good: 'เข้าเกียร์!', late: 'รอบเกินไปหน่อย', early: 'เกียร์กระตุก!' };
const CAR_SVG = `<svg viewBox="0 0 60 30" stroke="#1d1a4a" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><path d="M4 21V15Q4 11 8 11H19L27 4H40L48 11H54Q57 11 57 15V21Z" fill="#ff5fa8"/><path d="M28 7H38L43 11H24Z" fill="#8fe3ff"/><path d="M33 7V11" stroke-width="2"/><circle cx="16" cy="22" r="5.5" fill="#1d1a4a"/><circle cx="45" cy="22" r="5.5" fill="#1d1a4a"/><circle cx="16" cy="22" r="2" fill="#fff" stroke="none"/><circle cx="45" cy="22" r="2" fill="#fff" stroke="none"/><path d="M53 14H56" stroke="#ffd84d" stroke-width="3"/><path d="M9 15H21" stroke="#fff" stroke-width="2"/></svg>`;
export function startDial() {
  if (!canAct() || !needs('dial', 'เครื่องยนต์')) { held.delete('KeyG'); return; }
  if (S.dialCd > 0) { floatNum(`พักเครื่องอีก ${Math.ceil(S.dialCd)} วิ`, 'note'); SFX.nope(); return; }
  if (handsBusy()) { busyNote(); return; }
  const box = openMini('dial', 'โอเวอร์ไดรฟ์ · เข้าเกียร์พุ่งชน', 'G', 'ค้าง G เร่งรอบ · กด W เข้าเกียร์ตอนเข็มอยู่ในโซน · ชมพูคือเป๊ะ · ค้างเส้นแดงนานเครื่องพัง');
  const gears = mkEl('div', 'gears'); gears.append(mkEl('span', 'glab', 'เกียร์'));
  for (let i = 1; i <= GEAR.n; i++) gears.append(mkEl('b', '', String(i)));
  const rpm = mkEl('div', 'rpm big gearbar'), rz = mkEl('span', 'rz'), rp = mkEl('span', 'rp'), rr = mkEl('span', 'rr'), rn = mkEl('em', 'rn');
  rp.style.left = `${GEAR.pLo * 100}%`; rp.style.width = `${(GEAR.pHi - GEAR.pLo) * 100}%`; rr.style.left = `${GEAR.red * 100}%`;
  rpm.append(rz, rp, rr, rn);
  const road = mkEl('div', 'road'), lane = mkEl('i', 'lane'), car = mkEl('i', 'car'), goal = mkEl('i', 'goal');
  car.innerHTML = CAR_SVG; goal.innerHTML = DUMMY_SVG; road.append(lane, goal, car);
  box.append(gears, rpm, road);
  startStance('dial', { g: 0, r: 0.2, time: GEAR.time, red: 0, sum: 0, prog: 0, dv: -1, res: [], gears, rpm, rz, rn, car, lane });
  SFX.engineStart(); paintGear(S.stance);
}
function paintGear(st) {
  const g = Math.min(st.g, GEAR.n - 1), lo = GEAR.lo[g], inZ = st.r >= lo && st.r <= GEAR.hi;
  st.rz.style.left = `${lo * 100}%`; st.rz.style.width = `${(GEAR.hi - lo) * 100}%`;
  st.rn.style.left = `${st.r * 100}%`;
  st.rpm.classList.toggle('in', inZ); st.rpm.classList.toggle('hot', st.r >= GEAR.red);
  [...st.gears.querySelectorAll('b')].forEach((b, i) => { b.className = i < st.g ? `done ${st.res[i]}` : i === st.g ? 'now' : ''; });
  st.car.style.left = `${Math.min(1, (st.g + st.r * 0.85) / GEAR.n) * 78}%`;
  // the card at the bottom mirrors the gauge
  el.rpmZone.style.left = st.rz.style.left; el.rpmZone.style.width = st.rz.style.width;
  el.rpmNeedle.style.left = `${st.r * 100}%`; el.rpmFill.style.width = `${st.g / GEAR.n * 100}%`; el.rpm.classList.toggle('in', inZ);
  const dv = Math.round(st.r * 10); if (dv !== st.dv) { st.dv = dv; el.dial.setValue?.(st.r * 2, false); }
}
STANCE.dial = {
  key(st, code) {
    if (code !== 'KeyW' && code !== 'Space' || st.done) return;
    const g = st.g, lo = GEAR.lo[g];
    const q = st.r >= GEAR.pLo && st.r <= GEAR.pHi ? 'perfect' : st.r >= lo && st.r <= GEAR.hi ? 'good' : st.r > GEAR.hi ? 'late' : 'early';
    st.res.push(q); st.sum += GEAR.pts[q]; st.g++; st.red = 0;
    st.r = q === 'early' ? GEAR.drop - 0.1 : GEAR.drop;
    MINI.hint.textContent = `${GEAR_TXT[q]} +${GEAR.pts[q]}`;
    const p = at(st.rpm, 0.85, 0.5);
    if (q === 'perfect') { kira(p.x, p.y - 24, { r: 12 }); SFX.spell(); replay(st.car, 'boost'); }
    else if (q === 'early') { SFX.nope(); replay(st.rpm, 'no'); }
    else SFX.clank();
    SFX.rev(0.6 + g * 0.3); heroAct('dial');
    paintGear(st);
    if (st.g >= GEAR.n) { st.done = true; endStance(); }
  },
  step(st, dt) {
    if (st.done) return;
    const gas = held.has('KeyG');
    if (gas) { SFX.engineStart(); st.r = Math.min(1, st.r + GEAR.rise[st.g] * dt); } else st.r = Math.max(0.12, st.r - GEAR.fall * dt);
    SFX.engineSet(st.r * 2);
    if (st.r >= GEAR.red) {
      st.red += dt; MINI.hint.textContent = 'เส้นแดง! เข้าเกียร์ หรือปล่อย G';
      if (st.red >= GEAR.blow) { st.blown = true; return endStance(); }
    } else st.red = Math.max(0, st.red - dt);
    st.time -= dt; miniBar(st.time / GEAR.time);
    if (st.time <= 0) return endStance();
    st.prog += (60 + st.g * 70 + st.r * 90) * dt; st.lane.style.backgroundPositionX = `${-st.prog}px`;
    paintGear(st);
  },
  end(st, cancel) {
    SFX.engineStop();
    el.dial.setValue?.(0, false); el.rpmNeedle.style.left = '0%'; el.rpmFill.style.width = '0%'; el.rpm.classList.remove('in');
    if (cancel) { S.dialCd = 1.5; closeMini('dial'); return; }
    if (st.blown) return stallDial(st);
    if (!st.sum) { MINI.hint.textContent = 'หมดเวลา! ยังไม่ได้เข้าเกียร์เลย'; S.dialCd = 1.5; closeMini('dial', 500); return; }
    fireDial(st);
  },
};
function fireDial(st) {
  const dmg = GEAR.base + st.sum, full = st.g >= GEAR.n, clean = full && st.res.every((q) => q === 'perfect');
  const dd = at(st.car, 0.5, 0.5), c = bossPt();
  MINI.hint.textContent = full ? (clean ? `เป๊ะทุกเกียร์! พุ่งชน ${dmg}` : `ครบ 4 เกียร์! พุ่งชน ${dmg}`) : `หมดเวลา! พุ่งเท่าที่ได้ ${dmg}`;
  closeMini('dial', 650);
  S.dialCd = GEAR.cd;
  animeBolt(dd.x, dd.y - 10, c.x, c.y, { width: 18, color: 'pink', life: 0.34 });
  later(90, () => {
    SFX.boom();
    inkBurst(c.x, c.y, { r: 200, spikes: 16, doubleLayer: true, life: 0.4 });
    impactRays(c.x, c.y, { innerR: 90, outerR: 280, life: 0.44 });
    yutaponCubes(c.x, c.y, { n: 14, speed: 340, size: 17 });
    sfx('dogon', c.x, c.y - 180, { size: 170, life: 0.7 });
    shake(9);
    hitBoss(dmg, { heavy: true, crit: clean, src: 'dial' });
  });
}
function stallDial(st) {
  const p = at(st.rpm, 0.95, 0.5);
  MINI.hint.textContent = 'เครื่องพัง! ค้างเส้นแดงนานไป'; replay(st.rpm, 'no'); closeMini('dial', 650);
  S.dialCd = GEAR.stall; SFX.fizzle();
  puff(p.x, p.y, { n: 8, size: 20, life: 0.8 });
  floatNum('เครื่องพัง!', 'note'); log(`เครื่องพัง! พักเครื่อง ${GEAR.stall} วิ`);
}
