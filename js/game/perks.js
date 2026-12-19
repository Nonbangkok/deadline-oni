import { $, at, auraSwirl, kira, later, mkEl, starNova } from '../core/util.js';
import { fxLite } from '../core/prefs.js';
import { SFX } from '../audio/sfx.js';
import { PERFECT } from '../data.js';
import { log, S } from '../state.js';
import { showBanner } from './stages.js';
import { heroPt } from '../fx/spectacle.js';
import { updatePhp } from '../ui/hud.js';

// ======================= perks: one of three after every stage =======================
export const PERK_LIST = {
  fist: { name: 'หมัดเหล็ก', d: 'ต่อยแรงขึ้นครั้งละ +3', c: '#ff5fa8', g: 'M18 26H42V44Q42 52 34 52H26Q18 52 18 44ZM22 18H40V26H22Z' },
  iron: { name: 'โล่ใจดี', d: 'กันได้ทุกครั้ง ฟื้นพลังใจ 3', c: '#8f8df7', g: 'M30 10L50 18V32Q50 46 30 54Q10 46 10 32V18Z' },
  timing: { name: 'จังหวะเทพ', d: 'ช่องกันเป๊ะกว้างขึ้น 0.12 วิ', c: '#ffd84d', g: 'M30 8A22 22 0 1 1 29.9 8ZM30 16V31L40 37' },
  mirror: { name: 'กระจกสะท้อน', d: 'ดาเมจสะท้อนตอนกันได้ ×2', c: '#8fe3ff', g: 'M14 48L46 12M20 12H46V38' },
  counter: { name: 'สวนหนัก', d: 'สวนท่าไม้ตายบอสแรงขึ้น 60%', c: '#ff5fa8', g: 'M12 44L28 28L36 36L52 16M40 16H52V28' },
  second: { name: 'ฮึดสู้', d: 'พลังใจหมด ฟื้นกลับมา 40% ด่านละครั้ง', c: '#ff7a59', g: 'M30 52Q10 40 10 24Q10 12 21 12Q27 12 30 18Q33 12 39 12Q50 12 50 24Q50 40 30 52ZM32 20L24 34H32L28 44' },
  weak: { name: 'เห็นจุดอ่อน', d: 'ทุกการโจมตีแรงขึ้น 10%', c: '#8f8df7', g: 'M30 8V20M30 40V52M8 30H20M40 30H52M30 22A8 8 0 1 1 29.9 22Z' },
  team: { name: 'ทีมเวิร์ค', d: 'เพื่อนในปาร์ตี้ตีแรงขึ้น 50%', c: '#7ed6a5', g: 'M20 26A7 7 0 1 1 19.9 26ZM40 26A7 7 0 1 1 39.9 26ZM8 50Q8 36 20 36Q32 36 32 50M28 50Q28 36 40 36Q52 36 52 50' },
  fire: { name: 'ไฟลุก', d: 'เกจท่าไม้ตายขึ้นไว 50%', c: '#ff7a59', g: 'M30 54Q14 54 14 38Q14 26 26 16Q24 28 32 30Q30 18 40 10Q48 24 46 38Q46 54 30 54Z' },
  regen: { name: 'หายใจลึก', d: 'ระหว่างสู้ ฟื้นพลังใจ 1 ทุก 2 วิ', c: '#7ed6a5', g: 'M14 46Q14 18 46 14Q46 46 14 46ZM14 46L34 26' },
  rest: { name: 'นอนเต็มอิ่ม', d: 'จบด่าน ฟื้นพลังใจเพิ่มอีก 35', c: '#b8b3ff', g: 'M40 10A20 20 0 1 0 50 40A16 16 0 0 1 40 10Z' },
  combo: { name: 'คอมโบไฟ', d: 'ทุก 10 คอมโบ ฟื้นพลังใจ 6', c: '#ffd84d', g: 'M34 6L16 34H30L24 54L44 24H30Z' },
  lucky: { name: 'ดวงดี', d: 'ทุกการตีมีโอกาส 12% แรง ×2', c: '#7ed6a5', g: 'M30 30Q18 10 30 10Q42 10 30 30Q50 18 50 30Q50 42 30 30Q42 50 30 50Q18 50 30 30Q10 42 10 30Q10 18 30 30ZM30 30L36 54' },
  gold: { name: 'กระเป๋าตังค์ใหญ่', d: 'รางวัลจบด่าน +30%', c: '#ffd84d', g: 'M30 8A22 22 0 1 1 29.9 8ZM30 16V44M38 22Q30 16 24 22Q22 30 30 30Q38 30 36 38Q30 44 22 38' },
  heart: { name: 'ใจใหญ่', d: 'พลังใจสูงสุด +20 (เติมให้เลย)', c: '#ff5fa8', g: 'M30 52Q10 40 10 24Q10 12 21 12Q27 12 30 18Q33 12 39 12Q50 12 50 24Q50 40 30 52Z' },
};
export const perk = (id) => !!S.perks?.includes(id);
export const perfWin = () => PERFECT + (perk('timing') ? 0.12 : 0);
const perkSvg = (id) => { const p = PERK_LIST[id]; return `<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="28" fill="${p.c}" stroke="#1d1a4a" stroke-width="3"/><path d="${p.g}" fill="#fff" stroke="#1d1a4a" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" fill-rule="evenodd"/></svg>`; };
export const PERKS = { open: false, opts: [], then: null };
export function showPerks(then) {
  const pool = Object.keys(PERK_LIST).filter((id) => !perk(id));
  if (!pool.length) { then(); return; }
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  PERKS.opts = pool.slice(0, 3); PERKS.then = then; PERKS.open = true;
  const box = $('#perkCards'); box.innerHTML = '';
  PERKS.opts.forEach((id, i) => {
    const p = PERK_LIST[id], b = mkEl('button', 'perkcard'); b.type = 'button'; b.dataset.i = i; b.style.setProperty('--i', i); b.style.setProperty('--pc', p.c);
    b.innerHTML = `<kbd>${i + 1}</kbd><span class="pi">${perkSvg(id)}</span>`; b.append(mkEl('b', '', p.name), mkEl('small', '', p.d));
    box.append(b);
  });
  $('#perks').hidden = false; SFX.unlock(); SFX.coin();
}
function pickPerk(i) {
  const id = PERKS.opts[i]; if (!id || !PERKS.open) return;
  S.perks = [...(S.perks || []), id];
  if (id === 'heart') { S.maxPhp += 20; S.php = Math.min(S.maxPhp, S.php + 20); updatePhp(); }
  const card = document.querySelector(`#perkCards .perkcard[data-i="${i}"]`);
  card?.classList.add('picked'); SFX.unlock(); SFX.spell();
  if (card && !fxLite()) { const c = at(card, 0.5, 0.35); starNova(c.x, c.y, { r: 130, life: 0.4 }); kira(c.x - 70, c.y - 50, { r: 14 }); kira(c.x + 70, c.y - 30, { r: 12 }); }
  renderPerkRow(); log(`ได้พลังพิเศษ “${PERK_LIST[id].name}” · ${PERK_LIST[id].d}`);
  PERKS.open = false;
  later(520, () => { $('#perks').hidden = true; const f = PERKS.then; PERKS.then = null; f?.(); });
}
export function perkKey(k) { const m = /^(?:Digit|Numpad)([1-3])$/.exec(k); if (m) pickPerk(+m[1] - 1); }
$('#perkCards').addEventListener('click', (e) => { const b = e.target.closest('.perkcard'); if (b) pickPerk(+b.dataset.i); });
export function renderPerkRow() {
  const row = $('#perkRow'); row.innerHTML = '';
  for (const id of S.perks || []) { const n = mkEl('i', 'pchip'); n.innerHTML = perkSvg(id); n.title = `${PERK_LIST[id].name} · ${PERK_LIST[id].d}`; row.append(n); }
}
export function stepPerks(real) {
  if (perk('regen') && S.php < S.maxPhp && (S.regenT += real) >= 2) { S.regenT = 0; S.php = Math.min(S.maxPhp, S.php + 1); updatePhp(); }
}
// "ฮึดสู้": the first knock-out of a stage brings you back
export function perkSave() {
  if (!perk('second') || S.secondUsed || S.mode !== 'fight') return false;
  S.secondUsed = true; S.php = Math.round(S.maxPhp * 0.4); updatePhp();
  showBanner('ฮึดสู้!', `พลังใจกลับมา ${S.php}`, 'ult'); SFX.unlock(); log('ฮึดสู้! ลุกขึ้นมาสู้ต่อ');
  const h = heroPt(); if (!fxLite()) { auraSwirl(h.x, h.y, 120, { life: 0.9 }); starNova(h.x, h.y, { r: 140, life: 0.4 }); }
  return true;
}
