import { at, burst, impactFlash, inkBurst, kutsunaBolt, later, lines, mkEl, puff, rnd, sfx, shards, slash, ticks, yutaponCubes, zSlash } from '../core/util.js';
import { SFX } from '../audio/sfx.js';
import { CHAIN_MAX, CHAIN_STEP, CHAIN_WINDOW, MAGIC, PUNCH, SHIELD, SLASH } from '../data.js';
import { el } from '../dom.js';
import { armed, bossPt, has, held, log, lvl, newCode, replay, S } from '../state.js';
import { floatNum, hitBoss } from './hit.js';
import { BEAT, FEVER } from '../weapons/common.js';
import { closeMini, MINI, openMini } from '../weapons/popup.js';
import { onBeat } from '../weapons/punch.js';
import { releaseSlash } from '../weapons/sword.js';
import { endUlt, fireUlt } from '../weapons/ultimate.js';
import { closePop } from '../boss/gimmicks.js';
import { eventKey } from '../boss/events.js';
import { perk } from '../game/perks.js';

// ======================= moves =======================
export const canAct = () => S.mode === 'fight' && !S.shield && !S.qte;
export const handsBusy = () => !!S.stance || S.slashing || (el.ult.holding && !el.ult.done);
let busyNoteT = 0;
export function busyNote() { const n = performance.now(); if (n - busyNoteT > 900) { busyNoteT = n; floatNum('มือไม่ว่าง!', 'note'); } }
export function needs(id, label) { if (armed(id)) return true; floatNum(has(id) ? `${label}ไม่ได้ติดตั้ง · ติดตั้งในร้าน` : `ยังไม่มี${label} · ซื้อในร้าน`, 'note'); SFX.nope(); return false; }

export function doPunch() {
  if (!canAct()) return;
  if (handsBusy()) { busyNote(); return; }
  const now = performance.now(), gap = now - S.lastPunch; if (gap < 110) return; S.lastPunch = now;
  const c = bossPt(), base = (PUNCH[lvl('punch')] + (perk('fist') ? 3 : 0)) * (S.feverT > 0 ? 2 : 1);
  // a deliberate punch on the beat lands hard; four beats in a row start a fever
  const beat = gap >= 280 && onBeat();
  if (beat) {
    const idx = Math.round(S.beatT / BEAT);
    if (idx !== S.lastBeatIdx) { S.beatN = idx === S.lastBeatIdx + 1 ? S.beatN + 1 : 1; S.lastBeatIdx = idx; }
    if (S.beatN >= 4) { S.beatN = 0; S.feverT = FEVER; floatNum('ฟีเวอร์หมัด!', 'heal'); SFX.unlock(); log('ต่อยตรงจังหวะ 4 ครั้ง ฟีเวอร์! หมัดแรง ×2 3 วิ'); }
  }
  const x = c.x + rnd(-80, 80), y = c.y + rnd(-70, 50);
  if (S.ghosted) { puff(x, y, { n: 3, size: 11, life: 0.5 }); hitBoss(base, { src: 'punch' }); return; }
  burst(x, y, { r: beat ? 80 : 44, life: 0.28 });
  puff(x, y, { n: 3, size: 11, life: 0.5 });
  ticks(x, y, { n: 4, r: 22, len: 13, dir: rnd(-2.6, -0.5) });
  if (beat) { impactFlash(x, y, { r: 100 }); shards(x, y, { n: 8 }); sfx('don', x + 10, y - 80, { size: 110, life: 0.5 }); }
  SFX.punch(beat);
  hitBoss(beat ? Math.round(base * 3.5) : base, { crit: beat, src: 'punch' });
}

function fireSlash(ch) {
  const [lo, hi] = SLASH[has('slashUp') ? 1 : 0], dmg = Math.round(lo + (hi - lo) * ch);
  const c = bossPt(), ang = -0.55 + rnd(-0.25, 0.25), len = 180 + 260 * ch;
  SFX.slash(ch);
  slash(c.x, c.y, { len, ang, thick: 12 + dmg * 0.3, life: 0.42 });
  lines(c.x - 80, c.y + 20, { n: 7, dir: Math.PI + ang, len: 70, spread: 60, life: 0.3 });
  if (ch >= 0.95) { zSlash(c.x, c.y, 260, 76, { life: 0.3 }); shards(c.x, c.y, { n: 10, speed: 280 }); }
  sfx(ch >= 0.95 ? 'shakin' : 'supa', c.x + 70, c.y - 150, { size: 100 + dmg, life: 0.6 });
  S.slashCd = 0.35;
  hitBoss(dmg, { heavy: ch >= 0.95, crit: ch >= 0.95, src: 'slash' });
}
el.slash.addEventListener('input', () => {
  if (S.slashing) return;
  const v = el.slash.valueAsNumber, now = performance.now();
  let g = S.slashG;
  if (!g || now - g.last > 250) g = S.slashG = { start: now, dist: 0, lastV: v, last: now };
  g.dist += Math.abs(v - g.lastV); g.lastV = v; g.last = now;
});
el.slash.addEventListener('change', () => {
  const g = S.slashG; S.slashG = null;
  if (S.slashing || !canAct() || !g || !armed('slash') || S.slashCd > 0) return;
  const dur = Math.max(0.05, (g.last - g.start) / 1000), speed = g.dist / dur;
  if (g.dist < 25 || speed < 110) { floatNum('ช้าไป!', 'note'); return; }
  fireSlash(Math.min(1, g.dist / 100 * Math.min(1, speed / 300)));
});

export function typeDigit(dg) {
  if (!canAct() || !needs('magic', 'คัมภีร์เวท')) return;
  const ins = el.otp.inputs; if (!ins) return;
  if (handsBusy()) { busyNote(); return; }
  // the first key opens the book mid-screen; it only counts if it already matches
  const opening = MINI.who !== 'magic';
  if (opening) openMagic();
  S.magicIdle = 0;
  const i = ins.findIndex((x) => !x.value); if (i < 0) return;
  if (dg !== S.code[i]) { if (!opening) spellMiss(); paintMagic(); return; }
  ins[i].value = dg; ins[i].dispatchEvent(new Event('input', { bubbles: true }));
  el.otp.blur(); paintMagic();
}
function openMagic() {
  const box = openMini('magic', 'คัมภีร์เวท · ร่ายรหัส', '0–9', 'พิมพ์รหัส 4 หลักด้วยปุ่มเลข · Backspace ลบ', false);
  MINI.mtag = mkEl('small', 'mtag'); MINI.mcode = mkEl('b', 'mcode'); MINI.mslots = mkEl('div', 'mslots');
  for (let i = 0; i < 4; i++) MINI.mslots.append(mkEl('i'));
  box.append(MINI.mtag, MINI.mcode, MINI.mslots);
  // a flash rune shows itself again when the book opens
  if (S.codeKind === 'flash') { S.codeShowT = 1.4; el.code.textContent = S.code; }
  paintMagic();
}
export function paintMagic() {
  if (MINI.who !== 'magic' || !MINI.mcode) return;
  if (MINI.mcode.textContent !== el.code.textContent) MINI.mcode.textContent = el.code.textContent;
  if (MINI.mtag.textContent !== el.codeTag.textContent) MINI.mtag.textContent = el.codeTag.textContent;
  MINI.mtag.classList.toggle('special', S.codeKind !== 'norm');
  const ins = el.otp.inputs || [];
  [...MINI.mslots.children].forEach((n, i) => { const v = ins[i]?.value || ''; if (n.textContent !== v) n.textContent = v; n.classList.toggle('on', !!v); });
}
// a wrong rune fizzles at once, so you lose a beat instead of four
function spellMiss() {
  SFX.fizzle(); S.spellChain = 0;
  floatNum('ผิด!', 'note'); replay(el.code, 'no'); if (MINI.who === 'magic') replay(MINI.mcode, 'no');
  const o = at(el.otp, 0.5, 0.3); puff(o.x, o.y, { n: 4, size: 12 });
  el.otp.clearAll?.();
  if (S.codeKind === 'flash' && S.codeShowT <= 0) { floatNum('ลืมรหัส! ร่ายใหม่', 'note'); log('จำรหัสผิด เวทสลาย ได้รหัสใหม่'); newCode(); }
}
export function eraseDigit() {
  const ins = el.otp.inputs; if (!ins) return;
  const i = ins.map((x) => !!x.value).lastIndexOf(true); if (i < 0) return;
  ins[i].value = ''; ins[i].dispatchEvent(new Event('input', { bubbles: true }));
}
// a bell note for each rune, whichever way it was typed
(el.otp.inputs || []).forEach((inp, i) => inp.addEventListener('input', () => { if (inp.value && S.mode === 'fight') SFX.rune(i); }));
el.otp.addEventListener('complete', (e) => {
  if (!canAct() || !armed('magic')) { later(400, () => el.otp.clearAll()); return; }
  const o = MINI.who === 'magic' ? at(MINI.mcode) : at(el.otp, 0.5, 0.3), c = bossPt();
  if (e.detail?.code === S.code) {
    if (MINI.who === 'magic') { MINI.hint.textContent = 'ร่ายสำเร็จ!'; closeMini('magic', 380); }
    const chained = S.stageT - (S.lastSpell ?? -99) <= CHAIN_WINDOW;
    S.spellChain = chained ? Math.min(CHAIN_MAX, (S.spellChain || 0) + 1) : 0; S.lastSpell = S.stageT;
    const dmg = Math.round(MAGIC[has('magicUp') ? 1 : 0] * (1 + CHAIN_STEP * S.spellChain) * (S.codeKind !== 'norm' ? 1.3 : 1));
    if (S.spellChain) floatNum(`เวทต่อเนื่อง ×${(1 + CHAIN_STEP * S.spellChain).toFixed(1)}`, 'heal');
    SFX.spell();
    kutsunaBolt(o.x, o.y, c.x, c.y, { width: 13, branches: 3, life: 0.4 });
    later(140, () => {
      inkBurst(c.x, c.y, { r: 180, doubleLayer: true, life: 0.36 });
      yutaponCubes(c.x, c.y - 20, { n: 12, speed: 300, size: 16 });
      sfx('bachi', c.x - 40, c.y - 170, { size: 140, life: 0.6 });
      hitBoss(dmg, { heavy: true, src: 'magic' });
    });
    newCode();
    later(120, () => el.otp.clearAll());
  } else { spellMiss(); }
});

el.dial.addEventListener('change', (e) => {
  const v = e.detail?.value ?? el.dial.value;
  if (!held.has('KeyG') && v > 0.2 && S.mode === 'fight' && armed('dial') && S.dialCd <= 0) SFX.rev(v);
});

el.ult.addEventListener('confirm', fireUlt);

let settingShield = false;
export function setShield(on) { if (!!el.shield.checked !== on) { settingShield = true; el.shield.flip(); settingShield = false; } }
export function raiseShield() {
  if (S.mode !== 'fight' || S.qte || S.shieldT > 0) return;
  if (S.shieldCd > 0) { floatNum(`โล่พักอีก ${S.shieldCd.toFixed(1)} วิ`, 'note'); SFX.nope(); return; }
  S.shieldT = SHIELD[lvl('shieldUp')].up; S.shieldAt = S.stageT;
  setShield(true);
}
export function paintShield() {
  const t = S.mode !== 'fight' ? 'พร้อม · กางได้ 1 วิ' : S.shieldT > 0 ? `กางอยู่ ${S.shieldT.toFixed(1)} วิ` : S.shieldCd > 0 ? `พัก ${S.shieldCd.toFixed(1)} วิ` : `พร้อม · กางได้ ${SHIELD[lvl('shieldUp')].up} วิ`;
  if (el.shieldState.textContent !== t) el.shieldState.textContent = t;
  el.player.classList.toggle('cool', S.mode === 'fight' && S.shieldCd > 0 && S.shieldT <= 0);
}
el.shield.addEventListener('change', () => {
  // a click on the switch counts as pressing Shift; the timer decides when it drops
  if (!settingShield) { const want = !!el.shield.checked; setShield(!want); if (want) raiseShield(); return; }
  S.shield = !!el.shield.checked;
  el.moves.inert = S.shield;
  el.moves.classList.toggle('guard', S.shield);
  if (S.shield) { releaseSlash(true); endUlt(); SFX.engineStop(); }
});
el.punch.addEventListener('click', doPunch);
el.stage.addEventListener('pointerdown', (e) => { const p = e.target.closest('.popup'); if (!p || S.mode !== 'fight') return; const q = S.pops.find((x) => x.n === p); if (q) closePop(q); });
el.comboStars.inert = true;
el.qteBox.addEventListener('pointerdown', (e) => { const t = e.target.closest('[data-k]'); if (t && S.qte?.kind === 'event') { e.preventDefault(); eventKey(t.dataset.k); } });

export function showMute() { el.mute.firstChild.textContent = SFX.muted ? 'เสียง ปิด ' : 'เสียง เปิด '; el.mute.setAttribute('aria-pressed', String(!SFX.muted)); }
el.mute.addEventListener('click', () => { SFX.setMuted(!SFX.muted); showMute(); el.mute.blur(); });
showMute();
