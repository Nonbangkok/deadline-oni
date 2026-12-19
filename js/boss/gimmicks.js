import { at, auraSwirl, burst, impactRays, mkEl, rnd, sfx, shards, starNova } from '../core/util.js';
import { SFX } from '../audio/sfx.js';
import { el } from '../dom.js';
import { bossPt, log, S, stageDef } from '../state.js';
import { floatNum } from '../combat/hit.js';
import { bossWaits } from '../weapons/stance.js';
import { chipHurt } from '../weapons/cards.js';
import { updateHp } from '../ui/hud.js';

// ======================= boss gimmicks =======================
export const SRC_NAME = { punch: 'หมัด', slash: 'ดาบ', magic: 'เวท', dial: 'โอเวอร์ไดรฟ์', gun: 'ปืนกล', bow: 'ธนู', bomb: 'ระเบิด', ult: 'ท่าไม้ตาย', combo: 'ไพ่คอมโบ' };
const POP_KEYS = 'HKLNPTUYIOZX', POP_ADS = ['ลดราคา 90%!', 'คุณคือผู้โชคดี!', 'อัปเดตเดี๋ยวนี้', 'ยอมรับคุกกี้?', 'แชร์ด่วน!', 'โหลดฟรี!', 'แบตใกล้หมด', 'มีข้อความใหม่ 99+'];
let gimmickNoteT = 0;
export function gimmickNote(text) { const n = performance.now(); if (n - gimmickNoteT > 800) { gimmickNoteT = n; floatNum(text, 'note'); } }
// firewall: the gate opens and shuts
function stepGate(real) {
  if (!(S.frozenT > 0)) S.gateT += real;
  const shut = S.gateT % 5.2 > 2.6;
  if (shut !== S.gateShut) {
    S.gateShut = shut; el.boss.classList.toggle('gated', shut);
    if (shut) { SFX.clank(); const c = bossPt(); shards(c.x, c.y, { n: 6, speed: 200 }); } else { SFX.unlock(); }
  }
}
// popup queen: windows pop up and need closing
function spawnPop() {
  if (S.pops.length >= 4) return;
  const free = [...POP_KEYS].filter((k) => !S.pops.some((p) => p.ch === k)), ch = free[Math.floor(rnd(0, free.length))];
  const n = mkEl('div', 'popup'); n.dataset.k = `Key${ch}`;
  const bar = mkEl('div', 'pbar'); bar.append(mkEl('span', '', 'ป๊อปอัป'), mkEl('kbd', '', ch));
  n.append(bar, mkEl('div', 'pbody', POP_ADS[Math.floor(rnd(0, POP_ADS.length))]));
  const w = el.stage.clientWidth, h = el.stage.clientHeight, slot = S.pops.length;
  n.style.left = `${[0.1, 0.72, 0.16, 0.66][slot] * w}px`; n.style.top = `${[0.18, 0.22, 0.56, 0.6][slot] * h}px`;
  el.stage.append(n); S.pops.push({ ch, n });
  SFX.tick(8);
}
export function closePop(p) {
  const { x, y } = at(p.n); burst(x, y, { r: 40, life: 0.25 }); sfx('pon', x, y - 50, { size: 70, life: 0.5 });
  p.n.remove(); S.pops = S.pops.filter((q) => q !== p); SFX.punch(false);
}
export function clearPops() { (S.pops || []).forEach((p) => p.n.remove()); S.pops = []; }
function stepPops(real) {
  if (S.qte || S.frozenT > 0 || bossWaits()) return;
  S.popT -= real;
  if (S.popT <= 0) { S.popT = 6.5; spawnPop(); spawnPop(); log('ป๊อปอัปเด้งมาบังจอ! พิมพ์ตัวอักษรเพื่อปิด'); }
  if (S.pops.length) { S.popHurt += real; if (S.popHurt >= 3) { S.popHurt = 0; chipHurt(S.pops.length * 2); } }
}
// mirror: it learns the weapon you lean on
export function mirrorLearn(src) {
  if (!SRC_NAME[src]) return;
  S.hist.push(src); if (S.hist.length > 5) S.hist.shift();
  if (S.hist.filter((x) => x === src).length >= 4 && S.resist !== src) {
    S.resist = src; S.resistT = 6; S.hist = [];
    const c = bossPt(); starNova(c.x, c.y, { r: 140, life: 0.35 }); SFX.block();
    floatNum(`ต้านทาน${SRC_NAME[src]}!`, 'note'); log(`อสูรกระจกปรับตัว ต้านทาน${SRC_NAME[src]} 6 วิ · สลับอาวุธ!`);
  }
}
// rewind clock: a cast you must break
function stepCast(real) {
  if (S.qte || S.frozenT > 0) return;
  if (!S.cast) {
    S.castCd -= real;
    if (S.castCd <= 0 && !S.warned && !bossWaits()) {
      S.cast = { t: 3, max: 3, need: 120, dealt: 0 }; el.cast.hidden = false; SFX.ultCharge();
      const c = bossPt(); auraSwirl(c.x, c.y + 20, 170, { life: 1 });
      log('อสูรร่ายย้อนเวลา! ตีให้ถึง 120 หรือระเบิด/แช่แข็งเพื่อขัด');
    }
    return;
  }
  S.cast.t -= real;
  el.castFill.style.width = `${(1 - S.cast.t / S.cast.max) * 100}%`;
  el.castText.textContent = `ย้อนเวลา · ตีอีก ${Math.max(0, S.cast.need - S.cast.dealt)} เพื่อขัด`;
  if (S.cast.t <= 0) {
    const h = Math.round(S.maxHp * 0.12); S.hp = Math.min(S.maxHp, S.hp + h); updateHp();
    S.cast = null; el.cast.hidden = true; S.castCd = 9;
    floatNum(`+${h}`, 'heal'); SFX.spell(); log(`ย้อนเวลาสำเร็จ ฟื้นเลือด ${h}`);
    const c = bossPt(); auraSwirl(c.x, c.y, 200, { life: 0.8 });
  }
}
export function breakCast(by) {
  if (!S.cast) return;
  S.cast = null; el.cast.hidden = true; S.castCd = 9;
  S.clock = Math.max(0, S.clock - 1.5);
  const c = bossPt(); impactRays(c.x, c.y, { innerR: 90, outerR: 260, life: 0.4 }); sfx('bachi', c.x, c.y - 180, { size: 140, life: 0.6 });
  floatNum('ขัดจังหวะ!', 'crit'); SFX.block(); log(`ขัดการร่ายย้อนเวลาได้${by ? `ด้วย${by}` : ''}!`);
}
export function stepGimmicks(real) {
  const d = stageDef();
  if (d.gate) stepGate(real);
  if (d.summon) stepPops(real);
  if (d.mirror && S.resistT > 0) { S.resistT -= real; if (S.resistT <= 0) { S.resist = ''; log('อสูรกระจกหายต้านทานแล้ว'); } }
  if (d.cast) stepCast(real);
}
