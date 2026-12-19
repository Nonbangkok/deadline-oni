import { $, mkEl } from '../core/util.js';
import { STAGES } from '../data.js';
import { fmtTime, S, stageDef } from '../state.js';
import { PAL } from '../party/party.js';
import { bossArt, heroClone } from '../hero/hero.js';
import { META } from './collection.js';
import { PERK_LIST } from '../game/perks.js';

// ======================= result card =======================
// the art is copied with its computed colours inlined, so it draws the same on a canvas
function artImage(node) {
  const host = mkEl('div'); host.style.cssText = 'position:fixed;left:-9999px;top:0;width:320px;height:340px'; host.append(node); document.body.append(host);
  const live = node.querySelector('svg'), copy = live.cloneNode(true), a = [live, ...live.querySelectorAll('*')], b = [copy, ...copy.querySelectorAll('*')];
  a.forEach((n, i) => {
    const cs = getComputedStyle(n), t = b[i];
    if (cs.display === 'none') { t.setAttribute('style', 'display:none'); return; }
    t.setAttribute('style', `fill:${cs.fill};stroke:${cs.stroke};stroke-width:${cs.strokeWidth};stroke-linecap:${cs.strokeLinecap};stroke-linejoin:${cs.strokeLinejoin};opacity:${cs.opacity};fill-opacity:${cs.fillOpacity}`);
  });
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); host.remove();
  return new Promise((res) => { const img = new Image(); img.onload = () => res(img); img.onerror = () => res(null); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy)); });
}
export const CARD = { open: false, then: null, canvas: null, text: '' };
async function drawCard(win) {
  const W = 1200, H = 630, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), d = stageDef(), ink = '#1d1a4a';
  try { await document.fonts.load('700 40px Mitr'); await document.fonts.load('500 20px Mitr'); } catch {}
  g.fillStyle = win ? '#fff4d6' : '#efeeff'; g.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha = 0.55; g.fillStyle = win ? '#ffe08a' : '#dcd9ff';
  for (let x = -H; x < W; x += 56) { g.beginPath(); g.moveTo(x, H); g.lineTo(x + 28, H); g.lineTo(x + 28 + H, 0); g.lineTo(x + H, 0); g.fill(); }
  g.restore();
  g.lineWidth = 10; g.strokeStyle = ink; g.strokeRect(5, 5, W - 10, H - 10);
  // boss behind, hero in front
  const [boss, hero] = await Promise.all([artImage(bossArt(d.look, d.body, S.phase >= 2 ? 'p2' : '')), artImage(heroClone(''))]);
  if (boss) { g.save(); g.globalAlpha = 0.28; g.drawImage(boss, 800, 150, 380, 444); g.restore(); }
  if (hero) g.drawImage(hero, 40, 150, 420, 446);
  const txt = (t, x, y, font, fill, stroke = 0) => { g.font = font; if (stroke) { g.lineWidth = stroke; g.strokeStyle = ink; g.lineJoin = 'round'; g.strokeText(t, x, y); } g.fillStyle = fill; g.fillText(t, x, y); };
  txt('เดดไลน์อสูร', 48, 92, '700 56px Mitr', '#fff', 10);
  txt(win ? `ชนะครบ ${STAGES.length} ด่าน!` : `ไปถึงด่าน ${S.stage + 1} · ${d.name}`, 470, 170, '700 44px Mitr', win ? '#ff5fa8' : ink, win ? 8 : 0);
  txt(META.title ? `ฉายา “${META.title}”` : 'ฮีโร่ออฟฟิศ', 472, 214, '500 26px Mitr', '#8f8df7');
  const stats = [['เวลารวม', fmtTime(S.total + (win ? 0 : S.stageT || 0))], ['คอมโบสูงสุด', `${S.maxCombo} ฮิต`], ['กันเป๊ะ', `${S.runPerfects || 0} ครั้ง`], ['เหรียญที่ได้', `${S.earned || 0}`]];
  stats.forEach(([k, v], i) => {
    const x = 470 + (i % 2) * 340, y = 250 + Math.floor(i / 2) * 110;
    g.fillStyle = '#fff'; g.strokeStyle = ink; g.lineWidth = 5; g.beginPath(); g.roundRect(x, y, 310, 92, 18); g.fill(); g.stroke();
    txt(k, x + 22, y + 34, '500 22px Mitr', '#6c69a8'); txt(v, x + 22, y + 76, '700 36px Mitr', ink);
  });
  const party = (S.party || []).map((id) => PAL[id]?.name).filter(Boolean), perks = (S.perks || []).map((id) => PERK_LIST[id].name);
  txt(party.length ? `ปาร์ตี้: ${party.join(' · ')}` : 'ลุยเดี่ยว', 472, 498, '500 24px Mitr', ink);
  if (perks.length) txt(`พลังพิเศษ: ${perks.slice(0, 4).join(' · ')}${perks.length > 4 ? ` +${perks.length - 4}` : ''}`, 472, 534, '500 22px Mitr', '#6c69a8');
  txt('สู้บอสด้วยคีย์บอร์ด · Sakuga VFX', 472, 590, '500 20px Mitr', '#8f8df7');
  CARD.text = win ? `ชนะเดดไลน์อสูรครบ ${STAGES.length} ด่าน! เวลา ${fmtTime(S.total)} คอมโบสูงสุด ${S.maxCombo} ฮิต` : `ไปถึงด่าน ${S.stage + 1} ในเดดไลน์อสูร · คอมโบสูงสุด ${S.maxCombo} ฮิต`;
  return cv;
}
export async function showCard(win, then) {
  CARD.then = then; CARD.canvas = null;
  try { CARD.canvas = await drawCard(win); } catch { CARD.canvas = null; }
  if (!CARD.canvas) { then(); return; }
  $('#cardImg').src = CARD.canvas.toDataURL('image/png'); $('#cardNote').textContent = '';
  CARD.open = true; $('#card').hidden = false;
}
export function cardKey(k) {
  if (k === 'KeyD') {
    const a = document.createElement('a'); a.href = CARD.canvas.toDataURL('image/png'); a.download = 'deadline-oni.png'; a.click();
    $('#cardNote').textContent = 'บันทึกรูปแล้ว';
  } else if (k === 'KeyS') shareCard();
  else if (k === 'Enter' || k === 'Escape' || k === 'Space') { CARD.open = false; $('#card').hidden = true; const f = CARD.then; CARD.then = null; f?.(); }
}
async function shareCard() {
  const note = $('#cardNote');
  try {
    const blob = await new Promise((r) => CARD.canvas.toBlob(r, 'image/png')), file = new File([blob], 'deadline-oni.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text: CARD.text }); note.textContent = 'แชร์แล้ว'; return; }
    await navigator.clipboard.writeText(CARD.text); note.textContent = 'เครื่องนี้แชร์รูปตรง ๆ ไม่ได้ · คัดลอกข้อความสรุปไว้แล้ว กด D เพื่อบันทึกรูป';
  } catch { note.textContent = 'แชร์ไม่สำเร็จ · กด D เพื่อบันทึกรูปแทน'; }
}
$('#card').addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b) cardKey(b.dataset.c); });
