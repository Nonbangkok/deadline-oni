import { at, burst, focusLines, groundSlamSmoke, impactFlash, inkBurst, later, mkEl, rnd, sfx, starNova, yutaponCubes } from '../core/util.js';
import { SFX } from '../audio/sfx.js';
import { ARROW_ALIAS, ARROWS } from '../data.js';
import { el } from '../dom.js';
import { bossPt, log, replay, S, shake } from '../state.js';
import { floatNum, hitBoss } from '../combat/hit.js';
import { busyNote, canAct, handsBusy, needs } from '../combat/moves.js';
import { rndArrow, ULT_NOTES, ULT_SPAN } from './common.js';
import { closeMini } from './popup.js';
import { endStance, STANCE, startStance } from './stance.js';
import { heroAct } from '../hero/hero.js';
import { updateUlt } from '../ui/hud.js';

// ---- ultimate: a short rhythm chart ----
export function startUlt() {
  if (!canAct() || !needs('ult', 'ท่าไม้ตาย')) return;
  if (S.ult < 100) { floatNum(`เกจ ${Math.floor(S.ult)}%`, 'note'); return; }
  if (handsBusy()) { busyNote(); return; }
  closeMini();
  const notes = []; let t = 0.75;
  for (let i = 0; i < ULT_NOTES; i++) { notes.push({ k: rndArrow(notes[i - 1]?.k), t, state: 'live', n: null }); t += rnd(0.24, 0.34); }
  el.hiway.querySelectorAll('.note').forEach((n) => n.remove());
  notes.forEach((o) => { o.n = mkEl('kbd', 'note', ARROWS[o.k]); el.hiway.append(o.n); });
  startStance('ult', { notes, perfect: 0, good: 0, endT: t + 0.4 });
  el.ultGame.hidden = false; el.ultScore.textContent = 'กด W A S D ตอนโน้ตแตะเส้น';
  const c = bossPt(); focusLines(c.x, c.y, { rx: 200, ry: 200, outer: 1100, n: 70, life: 0.8 });
  SFX.ultCharge(); el.stage.classList.add('qte-on');
}
function ultPower(st) { return 150 + st.perfect * 25 + st.good * 12; }
STANCE.ult = {
  key(st, code) {
    const got = ARROW_ALIAS[code] || code; if (!ARROWS[got]) return;
    let best = null;
    for (const o of st.notes) if (o.state === 'live' && o.k === got && Math.abs(o.t - st.t) <= 0.22 && (!best || Math.abs(o.t - st.t) < Math.abs(best.t - st.t))) best = o;
    if (!best) { SFX.nope(); replay(el.hiway, 'no'); return; }
    const pf = Math.abs(best.t - st.t) <= 0.1;
    best.state = pf ? 'perfect' : 'good'; best.n.className = `note ${best.state}`;
    if (pf) st.perfect++; else st.good++;
    SFX.rune(Math.min(3, st.perfect + st.good - 1) % 4);
    const p = at(best.n); burst(p.x, p.y, { r: pf ? 44 : 30, life: 0.22 });
    el.ultScore.textContent = `${pf ? 'เป๊ะ!' : 'ดี'} · พลัง ${ultPower(st)}`;
    const pct = Math.round((st.perfect + st.good * 0.5) / ULT_NOTES * 100);
    if (el.ult.fill) el.ult.fill.style.width = `${pct}%`; if (el.ult.txt) el.ult.txt.textContent = `${pct}%`;
  },
  step(st, dt) {
    st.t += dt;
    for (const o of st.notes) {
      o.n.style.left = `${10 + (o.t - st.t) / ULT_SPAN * 88}%`;
      if (o.state === 'live' && st.t - o.t > 0.22) { o.state = 'miss'; o.n.className = 'note miss'; }
    }
    if (st.t >= st.endT) endStance();
  },
  end(st, cancel) {
    el.ultGame.hidden = true; el.stage.classList.remove('qte-on');
    if (cancel) { el.ult.reset?.(); return; }   // the gauge stays full
    S.ult = 0; S.ultPower = ultPower(st); S.ultFiring = true; updateUlt();
    log(`ท่าไม้ตาย! เป๊ะ ${st.perfect} ดี ${st.good} · พลัง ${S.ultPower}`);
    if (el.ult.triggerRelease) el.ult.triggerRelease(); else fireUlt();
  },
};
export function endUlt() {}
export function fireUlt() {
  if (!S.ultFiring) return;
  S.ultFiring = false; heroAct('ult');
  const c = bossPt(), dmg = S.ultPower || 250;
  focusLines(c.x, c.y, { rx: 190, ry: 190, outer: 1300, n: 76, life: 0.75 });
  later(90, () => {
    SFX.boom();
    impactFlash(c.x, c.y, { r: 240, life: 0.4 });
    inkBurst(c.x, c.y, { r: 300, spikes: 18, doubleLayer: true, life: 0.5 });
    starNova(c.x, c.y, { r: 200, life: 0.42 });
  });
  later(180, () => {
    yutaponCubes(c.x, c.y, { n: 24, speed: 460, size: 22, life: 1.1 });
    groundSlamSmoke(c.x, c.y + 170, { halfW: 260, height: 180, life: 0.8 });
    sfx('zubaan', c.x, c.y - 210, { size: 250, life: 1.2 });
    shake(18);
    hitBoss(dmg, { heavy: true, src: 'ult' });
  });
  later(1500, () => el.ult.reset());
}
