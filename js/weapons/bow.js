import { animeBolt, at, burst, impactRays, kira, later, mkEl, rnd, sfx, ticks, zSlash } from '../core/util.js';
import { SFX } from '../audio/sfx.js';
import { bossPt, log, replay, S } from '../state.js';
import { floatNum, hitBoss } from '../combat/hit.js';
import { busyNote, canAct, handsBusy, needs } from '../combat/moves.js';
import { BOW } from './common.js';
import { closeMini, MINI, miniBar, openMini } from './popup.js';
import { endStance, STANCE, startStance } from './stance.js';
import { heroAct } from '../hero/hero.js';

// ---- bow: a shield spins round the boss's heart; loose when the gap comes round ----
export function startBow() {
  if (!canAct() || !needs('bow', 'ธนู')) return;
  if (S.bowCd > 0) { floatNum(`เก็บลูกธนูอีก ${S.bowCd.toFixed(1)} วิ`, 'note'); SFX.nope(); return; }
  if (handsBusy()) { busyNote(); return; }
  const box = openMini('bow', 'ธนู · ยิงผ่านช่องโล่', 'E', 'กด E หรือ Space ตอนช่องว่างหมุนมาด้านล่าง · ลูกธนูใช้เวลาบินนิดนึง ยิงดักไว้');
  box.insertAdjacentHTML('beforeend', `<svg class="bowsvg" viewBox="-62 -50 124 116" aria-hidden="true">
    <circle class="halo" r="47"/><line class="aim" x1="0" y1="48" x2="0" y2="-2"/>
    <circle class="core" r="13"/><circle class="corein" r="5"/><circle class="ring" r="34"/>
    <line class="arw" x1="0" y1="0" x2="0" y2="14"/><path class="bowb" d="M-20 62Q0 44 20 62"/><path class="bows" d="M-20 62L20 62"/></svg>`);
  const quiver = mkEl('div', 'quiver'); for (let i = 0; i < 3; i++) quiver.append(mkEl('i'));
  box.append(quiver);
  const svg = box.querySelector('svg');
  startStance('bow', { k: 0, ang: rnd(120, 330), time: BOW.time, fly: null, hits: 0, centers: 0,
    svg, ring: svg.querySelector('.ring'), arw: svg.querySelector('.arw'), quiver: [...quiver.children] });
  paintRing(S.stance); SFX.charge();
}
const bowRing = (st) => BOW.rings[Math.min(st.k, BOW.rings.length - 1)];
function paintRing(st) {
  const g = bowRing(st).gap, C = 2 * Math.PI * 34;
  st.ring.setAttribute('stroke-dasharray', `${(C * (360 - g) / 360).toFixed(1)} ${(C * g / 360).toFixed(1)}`);
  st.ring.setAttribute('transform', `rotate(${(st.ang - (360 - g / 2)).toFixed(1)})`);
  st.quiver.forEach((q, i) => q.classList.toggle('now', i === st.k && !st.fly));
}
STANCE.bow = {
  key(st, code) {
    if (code !== 'KeyE' && code !== 'Space' && code !== 'KeyJ') return;
    if (st.fly || st.k >= 3) return;
    st.fly = { t: 0 }; SFX.bow(0); heroAct('bow');
    st.arw.style.display = 'inline';
  },
  step(st, dt) {
    st.time -= dt; miniBar(st.time / BOW.time);
    st.ang = (st.ang + bowRing(st).sp * dt + 360) % 360; paintRing(st);
    const f = st.fly;
    if (f) {
      f.t += dt;
      if (!f.done && f.t >= BOW.travel) {
        // where the gap is at the moment the arrow meets the ring decides it
        f.done = true;
        const off = Math.abs(((st.ang - 90) % 360 + 540) % 360 - 180), half = bowRing(st).gap / 2 - 5;
        f.pass = off <= half; f.center = off <= half * 0.42;
        const q = st.quiver[st.k];
        if (f.pass) {
          st.hits++; if (f.center) st.centers++;
          q.className = f.center ? 'hit c' : 'hit';
          const b = at(st.svg, 0.5, 0.45), c = bossPt(), dmg = f.center ? BOW.center : BOW.hit;
          animeBolt(b.x, b.y, c.x, c.y, { width: f.center ? 14 : 9, color: f.center ? 'pink' : 'lav', life: 0.24 });
          SFX.bow(f.center ? 2 : 1); kira(b.x, b.y, { r: f.center ? 14 : 9 });
          MINI.hint.textContent = f.center ? 'กลางช่องพอดี!' : 'ผ่านช่อง!';
          later(100, () => {
            if (f.center) { zSlash(c.x, c.y, 200, 56, { life: 0.26 }); sfx('shakin', c.x + 80, c.y - 150, { size: 110, life: 0.55 }); }
            else burst(c.x, c.y, { r: 56 });
            hitBoss(dmg, { src: 'bow', heavy: f.center, crit: f.center, pierce: true });
          });
        } else {
          q.className = 'miss'; SFX.clank(); replay(st.ring, 'clang');
          MINI.hint.textContent = 'ติดโล่! รอช่องหมุนมาแล้วยิงดัก';
          const b = at(st.svg, 0.5, 0.72); ticks(b.x, b.y, { n: 4, r: 10, len: 9, life: 0.2 });
        }
      }
      // the arrow climbs to the ring; through the gap it carries on into the heart
      const y = f.t <= BOW.travel ? 48 - 14 * f.t / BOW.travel : f.pass ? Math.max(0, 34 - 21 * (f.t - BOW.travel) / BOW.travel) : 34;
      st.arw.setAttribute("transform", `translate(0 ${y.toFixed(1)})`);
      if (f.t >= BOW.travel * 2.1) { st.fly = null; st.arw.style.display = 'none'; st.k++; if (st.k >= 3) return endStance(); }
    }
    if (st.time <= 0 && !st.fly) endStance();
  },
  end(st, cancel) {
    S.bowCd = cancel ? BOW.cd / 2 : BOW.cd;
    MINI.hint.textContent = st.hits === 3 ? 'เข้าครบ 3 ดอก! ธนูทะลวง' : `เข้า ${st.hits} จาก 3 ดอก`;
    closeMini('bow', cancel ? 0 : 650);
    if (cancel) return;
    if (st.hits === 3) later(260, () => {
      const c = bossPt(); impactRays(c.x, c.y, { innerR: 80, outerR: 260, life: 0.4 }); SFX.bow(2);
      floatNum('ธนูทะลวง!', 'crit'); hitBoss(BOW.bonus, { src: 'bow', heavy: true, crit: true, pierce: true });
    });
    log(st.hits === 3 ? `ธนูเข้าครบ 3 ดอก (กลางช่อง ${st.centers}) ทะลวงอีก ${BOW.bonus}!` : `ธนูเข้า ${st.hits}/3 ดอก`);
  },
};
