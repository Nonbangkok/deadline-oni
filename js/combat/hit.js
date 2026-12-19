import { at, auraSwirl, capeVortex, focusLines, impactRays, pebble, ring, rnd, sfx, shards, Spring } from '../core/util.js';
import { calmMotion } from '../core/prefs.js';
import { SFX } from '../audio/sfx.js';
import { MOVES, P2_MOVE } from '../data.js';
import { el } from '../dom.js';
import { armed, B, bossPt, log, nums, pose, S, screenT, shake, stageDef } from '../state.js';
import { showBanner } from '../game/stages.js';
import { comboBlast, hitJuice, impactFrame, screenFlash } from '../fx/spectacle.js';
import { COMBO, FREEZE, STAR_SRC } from '../weapons/common.js';
import { breakCast, gimmickNote, mirrorLearn, SRC_NAME } from '../boss/gimmicks.js';
import { winStage } from '../game/flow.js';
import { HERO_SRC, heroAct } from '../hero/hero.js';
import { finisher } from '../hero/ult-finisher.js';
import { unlock } from '../ui/collection.js';
import { perk } from '../game/perks.js';
import { updateHp, updatePhp, updateUlt } from '../ui/hud.js';

// ======================= hitting the boss =======================
// src: punch | slash | magic | dial | ult | reflect
export function hitBoss(raw, o = {}) {
  if (S.mode !== 'fight') return;
  if (HERO_SRC[o.src]) heroAct(HERO_SRC[o.src]);
  const d = stageDef();
  if (S.ghosted && o.src === 'punch') { floatNum('ทะลุ!', 'note'); SFX.miss(); return; }
  let dmg = S.frozenT > 0 && o.src !== 'counter' ? Math.round(raw * (S.freezeMult || FREEZE.mult)) : raw;
  if (S.bugT > 0) dmg = Math.round(dmg * (S.bugAmp || 1.2));
  if (perk('weak')) dmg = Math.round(dmg * 1.1);
  if (perk('team') && o.src === 'pal') dmg = Math.round(dmg * 1.5);
  if (perk('lucky') && Math.random() < 0.12 && o.src !== 'pal') { dmg *= 2; o.crit = true; }
  if (d.gate && S.gateShut && !o.pierce && !['bomb', 'combo', 'counter'].includes(o.src)) { dmg = Math.max(1, Math.round(dmg * 0.25)); gimmickNote('ประตูปิด! เบาลง'); }
  if (d.summon && S.pops.length && o.src !== 'counter') dmg = Math.max(1, Math.round(dmg * Math.max(0.4, 1 - 0.15 * S.pops.length)));
  if (d.mirror) { if (o.src === S.resist) { dmg = Math.max(1, Math.round(dmg * 0.3)); gimmickNote(`ต้านทาน${SRC_NAME[o.src]}!`); } mirrorLearn(o.src); }
  if (d.armor && S.armorOff <= 0 && !o.pierce) {
    dmg = Math.max(1, dmg - d.armor);
    if (raw >= 60) {
      S.armorOff = 6;
      const c = bossPt(); shards(c.x, c.y, { n: 14, speed: 320 }); sfx('gachan', c.x + 90, c.y - 140, { size: 120, life: 0.6 }); SFX.clank();
      log('เกราะแตก! 6 วิ');
    } else if (raw < 20) SFX.clank();
  }
  S.hp = Math.max(0, S.hp - dmg); S.sinceHit = 0;
  if (S.cast) { S.cast.dealt += dmg; if (S.cast.dealt >= S.cast.need) breakCast(); }
  S.combo = S.comboT > 0 ? S.combo + 1 : 1; S.comboT = 1.6; S.maxCombo = Math.max(S.maxCombo, S.combo);
  if (S.combo >= 30) unlock('combo30');
  // combo cards: a star for every switch to a different weapon
  if (armed('combo') && STAR_SRC.has(o.src) && o.src !== S.lastSrc && S.stars < COMBO.stars) {
    S.lastSrc = o.src; S.stars++;
    if (el.comboStars.set) el.comboStars.set(S.stars); else el.comboStars.value = S.stars;
    if (S.stars === COMBO.stars) { floatNum('ไพ่คอมโบพร้อม! กด C', 'heal'); SFX.unlock(); }
  } else if (STAR_SRC.has(o.src)) S.lastSrc = o.src;
  if (armed('ult')) S.ult = Math.min(100, S.ult + dmg * 0.09 * (perk('fire') ? 1.5 : 1));
  B.sq.x = o.heavy ? 0.66 : 0.84; B.sq.to = 1;
  B.kx.x = (Math.random() < 0.5 ? -1 : 1) * (o.heavy ? 26 : 11); B.kx.to = 0;
  screenT.flash = o.heavy ? 0.12 : 0.06; screenT.hurt = o.heavy ? 0.45 : 0.2;
  floatNum(String(dmg), (o.crit || o.heavy ? 'crit' : '') + (dmg >= 100 ? ' huge' : dmg >= 45 ? ' big' : ''));
  hitJuice(dmg, o);
  if (S.combo >= 10 && S.combo % 10 === 0) { comboBlast(S.combo); if (perk('combo')) { S.php = Math.min(S.maxPhp, S.php + 6); updatePhp(); floatNum('+6 พลังใจ', 'heal'); } }
  if (S.combo >= 3) { el.combo.innerHTML = `${S.combo} HIT<small>คอมโบ!</small>`; B.combo.x = 1.35; B.combo.to = 1; }
  updateHp(); updateUlt();
  const frac = S.hp / S.maxHp;
  if (S.phase === 1 && frac <= (d.enrageAt || 0.5)) enrage(2);
  if (d.rage2 && S.phase === 2 && frac <= 0.25) enrage(3);
  while (S.ultMarks?.length && frac <= S.ultMarks[0]) { S.ultMarks.shift(); if (S.hp > 0) S.ultPending = true; }
  if (S.hp <= 0) { if (o.src === 'ult' && !d.bonus && !calmMotion) finisher(); else winStage(); }
}

export function floatNum(text, cls) {
  const n = document.createElement('div');
  n.className = 'num ' + (cls || '');
  n.textContent = text;
  el.stage.append(n);
  const w = el.stage.clientWidth, h = el.stage.clientHeight;
  const m = { n, x: w / 2 + rnd(-150, 110), y: h * rnd(0.18, 0.45), t: 0, s: new Spring(0.3, 520, 14), r: rnd(-0.15, 0.15) };
  m.s.to = 1; nums.push(m);
}

function enrage(level) {
  const d = stageDef();
  S.phase = level; S.period *= level === 2 ? 0.8 : 0.85; SFX.musicLevel(level);
  el.boss.classList.add('mad');
  const c = bossPt();
  auraSwirl(c.x, c.y + 30, 190, { life: 1.1 });
  focusLines(c.x, c.y, { rx: 180, ry: 180, outer: 950, n: 64, life: 0.6 });
  sfx('gogo', c.x, c.y - 220, { size: 170, life: 1.2 });
  if (d.bonus) { log(`${d.name} สั่นแรงขึ้น!`); return; }
  // a second (and for the final boss, third) form with a move it did not have before
  const first = P2_MOVE[d.look] || 'rush', move = level === 2 ? first : first === 'nova' ? 'rush' : 'nova';
  S.newMoves = [...(S.newMoves || []), move]; S.forceNext = move; S.morphT = 1.5;
  const form = level === 3 ? 'ร่างสุดท้าย' : 'ร่างคลั่ง';
  el.boss.classList.add(level === 3 ? 'p3' : 'p2');
  el.bossName.textContent = `${d.name} · ${form}`;
  screenT.flash = 0.3; B.sq.x = 0.55; B.sq.to = 1; if (!S.warned) pose('morph');
  impactRays(c.x, c.y, { innerR: 110, outerR: 330, life: 0.5 }); shake(16); SFX.boom();
  if (!calmMotion) { impactFrame(true); screenFlash('white'); capeVortex(c.x, c.y + 40, { scale: 2.2, life: 0.5 }); ring(c.x, c.y, { rx: 260, ry: 260, w: 10, life: 0.6 });
    for (let i = 0; i < 10; i++) pebble(c.x + rnd(-120, 120), c.y + 60, { size: rnd(8, 14), vy: rnd(-380, -200), drift: 260, life: 1 }); }
  if (level === 2 && (d.look === 'oni' || d.look === 'final')) { const h = at(el.boss, 0.3, 0.12); shards(h.x, h.y, { n: 10, speed: 260 }); sfx('bachi', h.x - 40, h.y - 70, { size: 100, life: 0.6 }); }
  showBanner('เปลี่ยนร่าง!', `${form} · ท่าใหม่ “${MOVES[move]}”`, 'ult');
  log(`${d.name} เปลี่ยนเป็น${form}! โจมตีถี่ขึ้น ได้ท่าใหม่ “${MOVES[move]}”`);
}
