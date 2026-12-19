import { at, auraSwirl, burst, focusLines, groundSlamSmoke, impactRays, inkBurst, kira, kutsunaBolt, later, rnd, sfx, starNova, zSlash } from '../core/util.js';
import { calmMotion } from '../core/prefs.js';
import { SFX } from '../audio/sfx.js';
import { ARROW_ALIAS, ARROWS } from '../data.js';
import { el } from '../dom.js';
import { armed, B, bossPt, log, pose, replay, S, shake, stageDef } from '../state.js';
import { showBanner } from '../game/stages.js';
import { hitBoss } from '../combat/hit.js';
import { counterFx, cutIn, growOrb, makeOrb, orbPush, throwOrb, ultCharging, ultStrike } from '../fx/ult-spectacle.js';
import { closeMini } from '../weapons/popup.js';
import { releaseSlash } from '../weapons/sword.js';
import { endUlt } from '../weapons/ultimate.js';
import { loseStars } from '../weapons/cards.js';
import { stepEvent } from './events.js';
import { lose } from '../game/flow.js';
import { heroAct } from '../hero/hero.js';
import { unlock } from '../ui/collection.js';
import { perk } from '../game/perks.js';
import { updatePhp, updateUlt } from '../ui/hud.js';

// ======================= boss ultimate: answer the prompt =======================
export function startBossUlt() {
  const u = stageDef().ult;
  S.ultPending = false;
  releaseSlash(true); endUlt(); closeMini(); SFX.engineStop();
  S.qte = { u, phase: 'charge', t: calmMotion ? 1.2 : 2.3, i: 0, count: 0, keys: [], fxT: 0 };
  el.stage.classList.add('qte-on'); el.arena.classList.add('danger'); el.boss.classList.add('charging'); pose('ult-up');
  el.vign.classList.add('ult'); SFX.musicUlt(true);
  if (calmMotion) showBanner('ท่าไม้ตายอสูร!', u.name, 'ult');
  else cutIn('boss', 'ท่าไม้ตายอสูร!', u.name);
  later(calmMotion ? 0 : 1450, () => {
    if (S.qte?.u !== u) return;
    const c = bossPt();
    auraSwirl(c.x, c.y + 30, 210, { life: 1.2 });
    focusLines(c.x, c.y, { rx: 190, ry: 190, outer: 1200, n: 80, life: 1.1 });
    sfx('gogo', c.x - 220, c.y - 60, { size: 130, life: 1.2 });
  });
  SFX.ultCharge();
  log(`${stageDef().name} ใช้ท่าไม้ตาย “${u.name}”! โล่กันไม่ได้`);
}
function openQte() {
  const q = S.qte, u = q.u;
  q.phase = 'input'; q.t = u.time;
  el.qteName.textContent = `“${u.name}”`;
  el.qteKeys.innerHTML = '';
  if (u.type === 'seq') {
    const names = Object.keys(ARROWS);
    for (let i = 0; i < u.n; i++) {
      let k; do { k = names[Math.floor(rnd(0, 4))]; } while (i && k === q.keys[i - 1] && Math.random() < 0.6);
      q.keys.push(k);
      const kb = document.createElement('kbd'); kb.textContent = ARROWS[k]; kb.dataset.k = k;
      el.qteKeys.append(kb);
    }
    el.qteHint.textContent = 'กด W A S D ตามลำดับ · ผิดเสียเวลา';
  } else {
    const kb = document.createElement('kbd'); kb.className = 'mash'; kb.dataset.k = 'Space'; el.qteKeys.append(kb);
    el.qteHint.textContent = 'รัว Space ให้ครบก่อนเวลาหมด!';
  }
  paintQte();
  el.qte.hidden = false;
  SFX.alarm(true);
  makeOrb();
}
function paintQte() {
  const q = S.qte; if (!q) return;
  if (q.u.type === 'seq') [...el.qteKeys.children].forEach((kb, i) => { kb.classList.toggle('ok', i < q.i); kb.classList.toggle('now', i === q.i); });
  else el.qteKeys.firstChild.textContent = `Space ${q.count} / ${q.u.n}`;
}
el.qteKeys.addEventListener('pointerdown', (e) => { const kb = e.target.closest('kbd'); if (kb && S.qte) { e.preventDefault(); qteKey(kb.dataset.k); } });
export function qteKey(code) {
  const q = S.qte; if (!q || q.phase !== 'input') return;
  if (q.u.type === 'mash') {
    if (code !== 'Space' && code !== 'KeyJ') return;
    q.count++; SFX.tick(q.count);
    const kb = el.qteKeys.firstChild; replay(kb, 'hit');
    if (!calmMotion) { const k = at(kb); burst(k.x + rnd(-60, 60), k.y + rnd(-20, 10), { r: 30, life: 0.2 }); orbPush(); }
    paintQte();
    if (q.count >= q.u.n) resolveQte(1);
    return;
  }
  const got = ARROW_ALIAS[code] || code; if (!ARROWS[got]) return;
  const kb = el.qteKeys.children[q.i];
  if (got === q.keys[q.i]) {
    q.i++; SFX.rune(Math.min(3, q.i - 1));
    const p = at(kb); burst(p.x, p.y, { r: 36, life: 0.25 }); if (!calmMotion) { kira(p.x, p.y - 30, { r: 10 }); orbPush(); }
    paintQte();
    if (q.i >= q.u.n) resolveQte(1);
  } else { replay(kb, 'bad'); SFX.nope(); q.t -= 0.25; }
}
export function stepQte(real) {
  const q = S.qte;
  if (q.kind === 'event') return stepEvent(real);
  q.t -= real;
  if (q.phase === 'charge') { B.sc.to = 1.12; ultCharging(q, real); if (q.t <= 0) openQte(); return; }
  ultCharging(q, real); growOrb(1 - q.t / q.u.time);
  el.qteBar.querySelector('i').style.width = `calc(${Math.max(0, q.t / q.u.time) * 100}% - 6px)`;
  if (q.t <= 0) resolveQte(q.u.type === 'seq' ? q.i / q.u.n : Math.min(1, q.count / q.u.n));
}
export function closeQte() {
  S.qte = null; el.qte.hidden = true; el.qteBox.innerHTML = ''; delete el.qte.dataset.ev;
  el.stage.classList.remove('qte-on'); el.arena.classList.remove('danger'); el.boss.classList.remove('charging');
  B.sc.to = 1; el.vign.classList.remove('ult'); SFX.musicUlt(false);
}
function resolveQte(progress) {
  const d = stageDef();
  closeQte(); S.clock = 0;
  const c = bossPt(), p = at(el.phpBar, 0.5, 0.5);
  if (progress >= 1) {
    const dmg = Math.round(S.maxHp * 0.08 * (perk('counter') ? 1.6 : 1));
    counterFx(c);
    zSlash(c.x, c.y, 300, 90, { life: 0.34 });
    impactRays(c.x, c.y, { innerR: 100, outerR: 320, life: 0.46 });
    starNova(c.x, c.y, { r: 180, life: 0.4 });
    sfx('zubaan', c.x, c.y - 200, { size: 200, life: 1 });
    SFX.block(); SFX.spell();
    showBanner('สวนกลับ!', `ตอบโต้ “${d.name}” ได้ · -${dmg}`, 'win');
    S.blockCoins = (S.blockCoins || 0) + 5;
    if (armed('ult')) S.ult = Math.min(100, S.ult + 20);
    log(`ตอบโต้ท่าไม้ตายสำเร็จ! สวนกลับ ${dmg} +5 เหรียญ`); unlock('counter');
    pose('ult-reel'); hitBoss(dmg, { heavy: true, crit: true, src: 'counter', pierce: true });
    updateUlt();
    return;
  }
  pose('ult-slam');
  const dmg = Math.round(d.dmg * 2.4 * (1 - progress));
  // the orb is hurled at you first; the blow lands when it arrives
  const land = throwOrb(), hit = () => {
  if (S.mode !== 'fight') return;
  const c = bossPt(), p = at(el.phpBar, 0.5, 0.5);
  ultStrike(d, progress);
  kutsunaBolt(c.x, c.y + 40, p.x, p.y, { width: 22, branches: 4, life: 0.4 });
  inkBurst(p.x, p.y, { r: 170, spikes: 18, doubleLayer: true, life: 0.42 });
  groundSlamSmoke(p.x, p.y + 50, { halfW: 220, height: 150 });
  sfx('dogon', p.x, p.y - 100, { size: 170, life: 0.8 });
  SFX.boom(); SFX.hurt(); replay(el.player, 'ouch'); heroAct('hurt');
  shake(18);
  S.php = Math.max(0, S.php - dmg); S.combo = 0; S.comboT = 0; S.hitTaken++; loseStars();
  log(progress > 0 ? `กดได้ ${Math.round(progress * 100)}% · โดนท่าไม้ตาย -${dmg}` : `โดนท่าไม้ตายเต็ม ๆ -${dmg}`);
  updatePhp();
  if (S.php <= 0) lose();
  };
  if (land) later(land, hit); else hit();
}
