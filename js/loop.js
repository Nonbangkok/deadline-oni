import { puff, rnd, sfx, suctionLines } from './core/util.js';
import { calmMotion, fxLite, SET } from './core/prefs.js';
import { SFX } from './audio/sfx.js';
import { HIT_SPAN, MOVE_TIP, MOVES, SHIELD } from './data.js';
import { el } from './dom.js';
import { B, bossPt, log, lvl, nums, pose, S, screenT, stageDef } from './state.js';
import { floatNum } from './combat/hit.js';
import { bossAttack, pickAttack, setAlert } from './combat/boss-attack.js';
import { TELL } from './fx/spectacle.js';
import { paintShield, setShield } from './combat/moves.js';
import { bossWaits } from './weapons/stance.js';
import { stepWeapons } from './weapons/cards.js';
import { stepGimmicks } from './boss/gimmicks.js';
import { EVENTS, startEvent } from './boss/events.js';
import { stepParty } from './party/party.js';
import { winStage } from './game/flow.js';
import { heroRest } from './hero/hero.js';
import { SETS } from './ui/settings.js';
import { perfWin, stepPerks } from './game/perks.js';
import { startBossUlt, stepQte } from './boss/ult-qte.js';
import { updateChips, updateHp } from './ui/hud.js';

// ======================= frame loop =======================
let last = performance.now();
export function frame(t) {
  if (SETS.open) { last = t; requestAnimationFrame(frame); return; }
  const real = Math.min(0.5, (t - last) / 1000), dt = Math.min(0.05, real); last = t;
  if (S.mode === 'fight') {
    const d = stageDef(), WARN = d.warn || 2;
    S.stageT += real; S.sinceHit += real;
    if (S.graceT > 0) S.graceT -= real;
    const waits = bossWaits();
    if (!S.qte && !(S.frozenT > 0) && S.stance?.type !== 'ult') {
      S.clock += real;
      // while you finish a minigame the boss holds just short of its wind-up
      if (waits && !S.warned) S.clock = Math.min(S.clock, S.period - WARN - 0.01);
    }
    if (S.slashCd > 0) S.slashCd -= real;
    if (S.armorOff > 0) S.armorOff -= real;
    if (S.morphT > 0) S.morphT -= real;
    // ghost: 4 s solid, 3 s ghost
    if (d.ghost) {
      S.ghostT += real;
      const g = S.ghostT % 7 > 4;
      if (g !== S.ghosted) { S.ghosted = g; el.boss.classList.toggle('ghosted', g); if (g) { const c = bossPt(); puff(c.x, c.y, { n: 8, size: 24 }); log('ร่างผี! หมัดจะทะลุ'); } }
    }
    // heal when left alone
    if (d.heal && !S.qte && !(S.frozenT > 0) && S.sinceHit > 1.5 && S.hp < S.maxHp) {
      S.healAcc += d.heal * real;
      if (S.healAcc >= 1) { const h = Math.floor(S.healAcc); S.healAcc -= h; S.hp = Math.min(S.maxHp, S.hp + h); updateHp(); }
      if ((S.healTick = (S.healTick || 0) + real) > 1) { S.healTick = 0; floatNum(`+${d.heal}`, 'heal'); }
    }
    const left = S.period - S.clock;
    if (S.shieldT > 0) { S.shieldT -= real; if (S.shieldT <= 0) { S.shieldT = 0; S.shieldCd = SHIELD[lvl('shieldUp')].cd; setShield(false); } }
    else if (S.shieldCd > 0) S.shieldCd = Math.max(0, S.shieldCd - real);
    if (S.qte) stepQte(real);
    else if (S.ultPending && !S.warned && S.attackEnd <= 0 && !(S.frozenT > 0) && !(S.morphT > 0) && S.stance?.type !== 'ult' && !waits) startBossUlt();
    // every few attacks something comes rushing in instead
    if (left < WARN && !S.warned && !S.qte && !S.ultPending && S.atkN >= S.nextEvent && d.events.length) {
      const pool = d.events, opts = pool.length > 1 ? pool.filter((x) => x !== S.lastEvent) : pool;
      S.lastEvent = opts[Math.floor(rnd(0, opts.length))];
      S.nextEvent = S.atkN + 4 + Math.floor(rnd(0, 2));
      startEvent(S.lastEvent);
    }
    if (left < WARN && !S.warned && !S.qte && !S.ultPending) {
      S.warned = true; S.nextKind = pickAttack(); S.cdShown = 0; S.blinkT = 0;
      // the window in which a raised shield still covers every blow
      const win = Math.max(0.15, SHIELD[lvl('shieldUp')].up - (HIT_SPAN[S.nextKind] || 0));
      el.tZone.style.width = `${Math.min(1, win / WARN) * 100}%`;
      el.tPerf.style.width = `${Math.min(win, perfWin()) / WARN * 100}%`;
      B.warn.to = 1; B.sc.to = 1.08; setAlert(true);
      el.boss.style.setProperty('--wu', `${WARN}s`); pose(`wind-${S.nextKind}`);
      const c = bossPt();
      suctionLines(c.x, c.y, 210, 210, { n: 24, len: 64, life: 0.5 });
      sfx('gigigi', c.x - 230, c.y - 40, { size: 100, life: 1.1 });
      if (!fxLite()) TELL[S.nextKind]?.(c);
      log(`ระวัง! ${d.name} กำลังจะใช้ “${MOVES[S.nextKind]}” (${MOVE_TIP[S.nextKind] || 'ทีเดียว'})`);
    }
    if (S.warned) {
      el.tMark.style.left = `${Math.min(1, Math.max(0, 1 - left / WARN)) * 100}%`;
      const n = Math.max(1, Math.ceil(left));
      if (n !== S.cdShown) { S.cdShown = n; el.warnNum.textContent = n; B.warn.x = 1.5; B.warn.to = 1; SFX.alarm(n === 1); }
      const key = (S.shield ? 'safe:' : 'hot:') + S.nextKind;
      if (key !== S.alertKey) {
        S.alertKey = key;
        el.alert.classList.toggle('safe', S.shield);
        el.alertText.textContent = S.shield ? `ตั้งการ์ดแล้ว · รอรับ “${MOVES[S.nextKind]}” ${MOVE_TIP[S.nextKind] || ''}` : `อสูรกำลังจะใช้ “${MOVES[S.nextKind]}” (${MOVE_TIP[S.nextKind] || 'ทีเดียว'}) · กด Shift ตอนเข็มเข้าช่อง!`;
      }
      S.blinkT += real;
      el.alert.classList.toggle('blink', !calmMotion && !S.shield && Math.floor(S.blinkT * 5) % 2 === 0);
    }
    if (left <= 0 && S.warned) {
      const kind = S.nextKind; S.clock = 0; S.warned = false; B.sc.to = 1; B.warn.to = 0; S.atkN++;
      S.attackEnd = bossAttack(kind);
    }
    if (S.attackEnd > 0) { S.attackEnd -= real; if (S.attackEnd <= 0 && !S.warned) setAlert(false); }
    if (S.mode === 'fight') el.intent.textContent = d.bonus ? `ด่านโบนัส! เหลือ ${Math.max(0, S.bonusT).toFixed(1)} วิ · ทุบให้แรงที่สุด` : S.qte?.kind === 'event' ? (S.qte.phase === 'charge' ? `${EVENTS[S.qte.type].title} เตรียมตัว!` : EVENTS[S.qte.type].hint) : S.qte ? (S.qte.phase === 'charge' ? 'ท่าไม้ตายอสูร! โล่กันไม่ได้ เตรียมกดตาม' : 'กดตามให้ทันเพื่อสวนกลับ!') : S.warned ? (S.shield ? 'ตั้งการ์ดแล้ว รอรับ!' : 'กด Shift ตอนเข็มเข้าช่อง!') : S.attackEnd > 0 ? 'ระวัง ยังโจมตีอยู่!' : waits && (S.ultPending || left <= WARN + 0.05) ? (S.stance ? 'อสูรรอให้เล่นมินิเกมจบก่อน' : 'ตั้งหลักแป๊บ อสูรกำลังจะมา') : `โจมตีครั้งต่อไปใน ${Math.max(0, left).toFixed(1)} วิ`;
    el.intent.classList.toggle('hot', !!S.qte || S.warned || S.attackEnd > 0);
    S.comboT -= real; if (S.comboT <= 0 && el.combo.textContent) el.combo.textContent = '';
    if (S.dialCd > 0) {
      S.dialCd -= real;
      el.dialLock.hidden = S.dialCd <= 0;
      el.dialLock.textContent = `ชาร์จใหม่ ${Math.ceil(Math.max(0, S.dialCd))} วิ`;
    }
    if (S.mode === 'fight') stepWeapons(real);
    if (S.mode === 'fight') stepParty(real);
    if (S.mode === 'fight') stepPerks(real);
    if (S.mode === 'fight') stepGimmicks(real);
    if (S.codeKind === 'flash' && S.codeShowT > 0) { S.codeShowT -= real; if (S.codeShowT <= 0) el.code.textContent = '••••'; }
    if (d.bonus && S.mode === 'fight') { S.bonusT -= real; if (S.bonusT <= 0) winStage(); }
    updateChips();
  }
  paintShield(); heroRest(t);
  if (el.intent2.textContent !== el.intent.textContent) el.intent2.textContent = el.intent.textContent;
  el.intent2.classList.toggle('hot', el.intent.classList.contains('hot'));
  const clockA = S.mode === 'fight' ? S.clock / S.period * 360 : 0;
  el.hand.setAttribute('transform', `rotate(${clockA.toFixed(1)} 120 192)`);

  const sq = B.sq.step(dt), kx = B.kx.step(dt), sc = Math.max(0, B.sc.step(dt)), dy = B.dy.step(dt);
  const tremble = S.warned && S.mode === 'fight' && !calmMotion ? rnd(-3, 3) : 0;
  const ts = t / 1000, alive = (S.mode === 'fight' || S.mode === 'idle') && !calmMotion && !(S.frozenT > 0);
  const breathe = alive ? Math.sin(ts * 2.6) * 0.018 : 0;
  const bob = alive && el.boss.dataset.look === 'ghost' ? Math.sin(ts * 1.9) * 9 : 0;
  const spin = S.mode === 'won' ? (1 - Math.min(1, sc)) * 540 : 0;
  el.boss.style.transform = `translate(${(kx + tremble).toFixed(1)}px, ${(dy + bob).toFixed(1)}px) rotate(${spin.toFixed(1)}deg) scale(${(sc * (1 + (1 - sq) * 0.6) * (1 - breathe * 0.6)).toFixed(3)}, ${(sc * sq * (1 + breathe)).toFixed(3)})`;
  if (screenT.flash > 0) { screenT.flash -= real; el.boss.classList.toggle('inv', screenT.flash > 0); }
  if (screenT.hurt > 0) screenT.hurt -= real;
  const hurting = screenT.hurt > 0 || (S.mode !== 'fight' && S.hp <= 0);
  el.face.style.display = hurting ? 'none' : ''; el.hurt.style.display = hurting ? '' : 'none';
  el.warn.style.transform = `scale(${Math.max(0, B.warn.step(dt)).toFixed(3)})`;
  el.combo.style.transform = `scale(${B.combo.step(dt).toFixed(3)})`;
  if (screenT.banner > 0) { screenT.banner -= real; if (screenT.banner <= 0) B.banner.to = 0; }
  el.banner.style.transform = `scale(${Math.max(0, B.banner.step(dt)).toFixed(3)})`;

  for (let i = nums.length - 1; i >= 0; i--) {
    const m = nums[i]; m.t += real; m.y -= 46 * real;
    const shrink = m.t > 0.55 ? Math.max(0, 1 - (m.t - 0.55) / 0.35) : 1;
    m.n.style.transform = `translate(${m.x}px, ${m.y}px) translate(-50%, -50%) rotate(${m.r}rad) scale(${(m.s.step(dt) * shrink).toFixed(3)})`;
    if (m.t > 0.9) { m.n.remove(); nums.splice(i, 1); }
  }

  if (screenT.shake > 0.3 && !calmMotion) {
    const sa = screenT.shake * +SET.shake; el.game.style.transform = sa > 0.3 ? `translate(${rnd(-sa, sa).toFixed(1)}px, ${rnd(-sa, sa).toFixed(1)}px)` : '';
    screenT.shake *= Math.pow(0.0008, dt);
  } else if (el.game.style.transform) { el.game.style.transform = ''; screenT.shake = 0; }
  requestAnimationFrame(frame);
}
