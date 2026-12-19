import { focusLines, impactRays, later, mkEl, rnd, sfx, starNova } from '../core/util.js';
import { SFX } from '../audio/sfx.js';
import { el } from '../dom.js';
import { bossPt, log, replay, S, shake } from '../state.js';
import { floatNum, hitBoss } from '../combat/hit.js';
import { busyNote, canAct, handsBusy, needs, paintMagic } from '../combat/moves.js';
import { BEAT, BOMB, BOW, COMBO, GUN } from './common.js';
import { closeMini, MINI, miniBar, openMini } from './popup.js';
import { endStance, STANCE, startStance } from './stance.js';
import { paintBeat } from './punch.js';
import { clearPops } from '../boss/gimmicks.js';
import { lose } from '../game/flow.js';
import { heroAct } from '../hero/hero.js';
import { updatePhp } from '../ui/hud.js';

// ---- combo cards: higher or lower, push your luck ----
const card = () => 1 + Math.floor(rnd(0, 9));
export function comboFinisher() {
  if (!canAct() || !needs('combo', 'ไพ่คอมโบ')) return;
  if (S.stars < COMBO.stars) { floatNum(`ดาว ${S.stars}/5 · สลับอาวุธเพื่อเก็บดาว`, 'note'); SFX.nope(); return; }
  if (handsBusy()) { busyNote(); return; }
  const box = openMini('combo', 'ไพ่คอมโบ · สูงหรือต่ำ', 'C', 'ทายใบต่อไป W สูงกว่า · S ต่ำกว่า · C เก็บดาเมจตอนนี้');
  const row = mkEl('div', 'mcards'), face = mkEl('b', 'mcard'), pick = mkEl('div', 'mpick');
  const up = mkEl('span'), dn = mkEl('span'); up.append(mkEl('kbd', '', 'W'), ' สูงกว่า'); dn.append(mkEl('kbd', '', 'S'), ' ต่ำกว่า');
  pick.append(up, dn); row.append(face, pick);
  const mults = mkEl('div', 'mults'); COMBO.mults.forEach((m) => mults.append(mkEl('span', '', `×${m}`)));
  const dmg = mkEl('b', 'mdmg');
  box.append(row, mults, dmg);
  startStance('cards', { v: 2 + Math.floor(rnd(0, 7)), steps: 0, time: 5, bust: false, face, mults, dmg });
  el.comboStars.hidden = true; paintCard(S.stance); SFX.coin();
}
function paintCard(st) {
  st.face.textContent = st.v;
  [...st.mults.children].forEach((n, i) => { n.className = i === st.steps ? 'on' : i < st.steps ? 'ok' : ''; });
  st.dmg.textContent = st.bust ? `ทายผิด! เหลือ ${COMBO.bust}` : `กด C เก็บได้ ${Math.round(COMBO.base * COMBO.mults[st.steps])}`;
  el.comboState.textContent = `×${COMBO.mults[st.steps]} · W สูง S ต่ำ · C เก็บ`;
}
STANCE.cards = {
  key(st, code) {
    if (code === 'KeyC') { endStance(); return; }
    if (code !== 'KeyW' && code !== 'KeyS') return;
    let nv; do { nv = card(); } while (nv === st.v);
    const right = code === 'KeyW' ? nv > st.v : nv < st.v;
    st.v = nv; replay(st.face, 'flip');
    if (right) { st.steps++; SFX.coin(); paintCard(st); if (st.steps >= 3) endStance(); }
    else { st.bust = true; st.face.classList.add('bad'); paintCard(st); SFX.nope(); endStance(); }
  },
  step(st, dt) { st.time -= dt; miniBar(st.time / 5); if (st.time <= 0) endStance(); },
  end(st, cancel) {
    el.comboStars.hidden = false;
    closeMini('combo', cancel ? 0 : 650);
    if (cancel) return;   // stars are kept
    S.stars = 0; S.lastSrc = ''; el.comboStars.value = 0;
    const dmg = st.bust ? COMBO.bust : Math.round(COMBO.base * COMBO.mults[st.steps]);
    const c = bossPt();
    focusLines(c.x, c.y, { rx: 170, ry: 170, outer: 1000, n: 60, life: 0.5 });
    later(80, () => {
      starNova(c.x, c.y, { r: st.bust ? 120 : 220, life: 0.45 }); impactRays(c.x, c.y, { innerR: 110, outerR: 330, life: 0.5 });
      sfx(st.bust ? 'pon' : 'kiraan', c.x, c.y - 200, { size: st.bust ? 120 : 190, life: 0.9 });
      SFX.spell(); if (!st.bust) SFX.boom(); shake(st.bust ? 4 : 12);
      hitBoss(dmg, { src: 'combo', heavy: !st.bust, crit: !st.bust });
    });
    log(st.bust ? `ทายไพ่พลาด เหลือ ${dmg}` : `ไพ่คอมโบ ×${COMBO.mults[st.steps]}! ${dmg}`);
  },
};
export function loseStars() { if (S.stars) { S.stars = Math.max(0, S.stars - 1); el.comboStars.value = S.stars; } }

export function stepWeapons(real) {
  if (S.stance) { const st = S.stance; STANCE[st.type].step?.(st, real); }
  if (S.mode !== 'fight') return;
  // punch rhythm
  const mb = SFX.musicBeat(); S.beatT = mb != null ? Math.max(0, mb) : S.beatT + real;
  if (S.beatN && Math.round(S.beatT / BEAT) > S.lastBeatIdx + 1) S.beatN = 0;
  if (S.feverT > 0) S.feverT -= real;
  paintBeat();
  // the spellbook folds away when you stop typing
  if (MINI.who === 'magic') { paintMagic(); if ((S.magicIdle += real) > 3.5) closeMini('magic', 200); }
  // reloads
  for (const k of ['gunCd', 'bowCd', 'bombCd']) if (S[k] > 0) S[k] = Math.max(0, S[k] - real);
  const on = (id) => S.stance?.type === id;
  paintCd(el.gunCdBar, el.gunState, S.gunCd, GUN.cd, 'บรรจุกระสุน', on('gun') ? 'กำลังยิง!' : 'พร้อม · กด Q เปิดเป้ายิง');
  paintCd(el.bowCdBar, el.bowState, S.bowCd, BOW.cd, 'เก็บลูกธนู', on('bow') ? 'กำลังเล็ง!' : 'พร้อม · กด E ยิงผ่านช่องโล่');
  paintCd(el.bombCdBar, el.bombState, S.bombCd, BOMB.cd, 'เตรียมระเบิด', on('bomb') ? 'ระเบิดกำลังตก!' : 'พร้อม · กด B');
  // freeze
  if (S.frozenT > 0) { S.frozenT -= real; if (S.frozenT <= 0) el.boss.classList.remove('frozen'); }
  else if (S.freezeCd > 0) S.freezeCd -= real;
  el.freezeLock.hidden = !(S.freezeCd > 0 && S.frozenT <= 0);
  el.freezeLock.textContent = `พักอีก ${Math.ceil(Math.max(0, S.freezeCd))} วิ`;
  el.freezeState.textContent = on('freeze') ? 'ค้าง A / D รับเกล็ดหิมะ!' : S.frozenT > 0 ? `แช่แข็งอยู่ ${S.frozenT.toFixed(1)} วิ` : 'กด V เก็บเกล็ดหิมะ';
  if (S.stance?.type !== 'cards') el.comboState.textContent = S.stars >= COMBO.stars ? 'ครบ 5 ดาว! กด C เปิดไพ่' : 'สลับอาวุธเพื่อเก็บดาว';
}
function paintCd(bar, txt, cd, max, busy, ready) {
  bar.querySelector('i').style.width = `calc(${(cd > 0 ? 1 - cd / max : 1) * 100}% - 6px)`;
  bar.classList.toggle('ready', cd <= 0);
  const t = cd > 0 ? `${busy} ${cd.toFixed(1)} วิ` : ready;
  if (txt.textContent !== t) txt.textContent = t;
}
export function chipHurt(dmg) {
  S.php = Math.max(0, S.php - dmg); S.hitTaken++; replay(el.player, 'ouch'); heroAct('hurt'); SFX.hurt(); updatePhp();
  if (S.php <= 0) lose();
}
export function clearWeapons() {
  if (S.stance) endStance(true);
  closeMini();
  S.frozenT = 0; el.boss.classList.remove('frozen');
  clearPops();
  if (S.cast) { S.cast = null; el.cast.hidden = true; }
}
