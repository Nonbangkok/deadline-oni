import { at, focusLines, impactRays, inkBurst, kira, later, puff, rnd, sfx, starNova, yutaponCubes } from '../core/util.js';
import { calmMotion } from '../core/prefs.js';
import { SFX } from '../audio/sfx.js';
import { STAGES } from '../data.js';
import { el } from '../dom.js';
import { B, bossPt, flyCoins, fmtTime, held, log, pose, readBest, replay, S, saveBest, showBest, stageDef } from '../state.js';
import { beginGame, showBanner } from './stages.js';
import { setAlert } from '../combat/boss-attack.js';
import { fireworks, impactFrame, screenFlash } from '../fx/spectacle.js';
import { dropOrb } from '../fx/ult-spectacle.js';
import { setShield } from '../combat/moves.js';
import { releaseSlash } from '../weapons/sword.js';
import { endUlt } from '../weapons/ultimate.js';
import { clearWeapons } from '../weapons/cards.js';
import { openShop } from '../shop/shop.js';
import { heroAct } from '../hero/hero.js';
import { META, recordWin, saveMeta } from '../ui/collection.js';
import { perk, perkSave, showPerks } from './perks.js';
import { showCard } from '../ui/result-card.js';
import { closeQte } from '../boss/ult-qte.js';

// ======================= start / end =======================
let onStart = beginGame;
function armStart(label, hint, fn) {
  el.start.textContent = label;
  el.startHint.innerHTML = '';
  el.startHint.append('กด ', Object.assign(document.createElement('kbd'), { textContent: 'Enter' }), ' ' + hint);
  onStart = fn; el.startWrap.hidden = false;
}
export function pressStart() { if (el.startWrap.hidden) return; el.startWrap.hidden = true; later(220, onStart); }
el.start.addEventListener('click', pressStart);

let onYes = null, onNo = null;
function ask(head, text, yes, no, fyes, fno, delay) {
  const r = el.dlg.shadowRoot;
  r.querySelector('h3').textContent = head;
  r.querySelector('p').textContent = text;
  r.querySelector('.confirm').textContent = yes;
  r.querySelector('.cancel').textContent = no;
  onYes = fyes; onNo = fno;
  later(delay, () => { el.over.hidden = false; requestAnimationFrame(() => el.dlg.open()); });
}
el.dlg.addEventListener('close', (e) => {
  later(650, () => { el.over.hidden = true; });
  const f = e.detail?.reason === 'confirm' ? onYes : onNo;
  onYes = onNo = null;
  if (f) later(400, f);
});

export function endFight(text) {
  if (S.qte) closeQte();
  dropOrb(); el.vign.classList.remove('ult');
  S.mode = 'over'; el.intent.textContent = text; el.intent.classList.remove('hot'); setAlert(false);
  setShield(false); releaseSlash(true); endUlt(); SFX.engineStop(); held.clear(); clearWeapons();
  el.boss.classList.remove('ghosted'); el.chips.innerHTML = '';
}

export let winNext = null, winTimer = 0;
export function runWinNext() { clearTimeout(winTimer); const f = winNext; winNext = null; if (f) f(); }
export function winStage() {
  pose(''); SFX.musicStop();
  S.total += S.stageT;
  const d = stageDef(), last = S.stage === STAGES.length - 1;
  endFight(`${d.name} ล้มแล้ว!`);
  S.mode = 'won';
  document.querySelectorAll('.card .new').forEach((n) => n.remove());
  const c = bossPt();
  if (!calmMotion) { impactFrame(true); screenFlash('white'); focusLines(c.x, c.y, { rx: 160, ry: 160, outer: 1000, n: 72, life: 0.7 }); }
  [0, 150, 300, 460].forEach((t, i) => later(t, () => {
    const x = c.x + rnd(-100, 100), y = c.y + rnd(-90, 70);
    inkBurst(x, y, { r: 140 + i * 35, doubleLayer: true, life: 0.4 }); yutaponCubes(x, y, { n: 8, speed: 320, size: 16 });
    SFX.punch(i === 3);
  }));
  later(560, () => { B.sc.to = 0; puff(c.x, c.y + 80, { n: 10, size: 30, life: 1.1 }); sfx('dododo', c.x, c.y - 190, { size: 190, life: 1 }); });
  log(`ล้ม${d.name}ได้แล้ว!`);
  const bonusNoHit = !d.bonus && S.hitTaken === 0 ? 30 : 0, blocks = S.blockCoins || 0; S.blockCoins = 0;
  const base = d.bonus ? Math.round((S.maxHp - S.hp) / 6) + (S.hp <= 0 ? 40 : 0) : d.reward;
  const gain = Math.round(base * (perk('gold') ? 1.3 : 1)) + bonusNoHit + blocks;
  S.coins += gain; S.earned = (S.earned || 0) + gain;
  recordWin(d);
  const parts = [d.bonus ? `สมบัติ ${base}` : `รางวัล ${base}`]; if (blocks) parts.push(`กันได้ ${blocks}`); if (bonusNoHit) parts.push(`ไม่โดนตีเลย ${bonusNoHit}`);
  later(720, () => {
    showBanner(last ? `ชนะครบ ${STAGES.length} ด่าน!` : d.bonus ? 'เก็บสมบัติ!' : 'ชนะ!', bonusNoHit ? 'ไม่โดนตีเลย! +30' : `+${gain} เหรียญ`, 'win');
    const s = at(el.banner);
    starNova(s.x, s.y, { r: 200, life: 0.5 }); impactRays(s.x, s.y, { innerR: 120, outerR: 320, life: 0.5 });
    kira(s.x - 200, s.y - 70, { r: 20 }); kira(s.x + 210, s.y - 40, { r: 16 }); kira(s.x + 150, s.y + 80, { r: 12 });
    SFX.fanfare(last);
    replay(el.player, 'cheer'); heroAct('cheer');
    if (!last) fireworks(6);
    flyCoins(gain);
  });
  if (last) {
    for (let k = 0; k < 7; k++) later(1000 + k * 240, () => {
      const r = el.stage.getBoundingClientRect(), p = at(el.stage, rnd(0.1, 0.9), rnd(0.1, 0.8));
      if (!r.width) return;
      (k % 2 ? starNova : inkBurst)(p.x, p.y, { r: rnd(90, 150), life: 0.45 });
      kira(p.x + rnd(-60, 60), p.y + rnd(-60, 60), { r: 14 });
    });
    const b = readBest() || {}, isBest = !b.time || S.total < b.time;
    if (isBest) { b.time = S.total; b.far = STAGES.length; saveBest(b); }
    showBest();
    later(2900, () => showCard(true, () => ask(`ชนะครบ ${STAGES.length} ด่าน!`, `ล้มจ้าวเดดไลน์ได้ เวลารวม ${fmtTime(S.total)} คอมโบสูงสุด ${S.maxCombo} ฮิต${isBest ? ' · สถิติใหม่!' : ''}`, 'เล่นใหม่ตั้งแต่ต้น', 'ปิด',
      beginGame, () => armStart('เล่นใหม่', 'เพื่อเริ่มด่าน 1', beginGame), 100)));
  } else {
    winNext = () => {
      S.stage++;
      const rest = 35 + (perk('rest') ? 35 : 0);
      S.php = Math.min(S.maxPhp, S.php + rest);
      showPerks(() => openShop(`ผ่านด่าน ${S.stage}! +${gain} เหรียญ`, `${parts.join(' · ')} · ฟื้นพลังใจ +${rest}`));
    };
    winTimer = later(1900, runWinNext);
  }
}

export function lose() {
  if (perkSave()) return;
  pose(''); SFX.musicStop(); S.heroKO = true; heroAct('');
  META.lost[S.stage] = 1; saveMeta();
  endFight('พลังใจหมดแล้ว');
  const c = bossPt();
  B.sq.x = 1.3; B.sq.to = 1;
  sfx('don', c.x, c.y - 190, { size: 160, life: 0.9 });
  log('พลังใจหมด… อสูรชนะ');
  const blocks = S.blockCoins || 0; S.blockCoins = 0; if (blocks) { S.coins += blocks; el.coins.textContent = S.coins; }
  const retry = () => { S.php = S.maxPhp; S.ult = 0;  openShop('เตรียมตัวใหม่', `แพ้ที่ด่าน ${S.stage + 1} · ซื้อของเพิ่มแล้วลองอีกครั้ง พลังใจเต็ม`); };
  later(1000, () => showCard(false, () => ask(`แพ้ที่ด่าน ${S.stage + 1}`, `ทำดาเมจได้ ${S.maxHp - S.hp} จาก ${S.maxHp} · ของที่ซื้อแล้วยังอยู่`, 'เข้าร้านแล้วลองใหม่', 'เริ่มใหม่ทั้งหมด',
    retry, beginGame, 100)));
}
