import { $, mkEl } from '../core/util.js';
import { SET } from '../core/prefs.js';
import { SFX } from '../audio/sfx.js';

// ======================= on-screen buttons for touch screens =======================
const PAD_KEY = { F: ['KeyF', 'ดาบ'], Q: ['KeyQ', 'ปืน'], E: ['KeyE', 'ธนู'], B: ['KeyB', 'ระเบิด'], V: ['KeyV', 'น้ำแข็ง'], C: ['KeyC', 'ไพ่'], G: ['KeyG', 'เกียร์'], R: ['KeyR', 'ไม้ตาย'] };
const padOn = () => SET.touch === 'on' || (SET.touch === 'auto' && matchMedia('(pointer: coarse)').matches);
export function applyPad() { const on = padOn(); $('#pad').hidden = !on; document.body.classList.toggle('touch', on); }
export function renderPad() {
  const box = $('#padActs'); if (!box) return; box.innerHTML = '';
  const add = (code, label, cls = '') => { const b = mkEl('b', cls); b.dataset.c = code; b.innerHTML = `<i>${label[0]}</i><small>${label[1]}</small>`; box.append(b); };
  add('Space', ['Space', 'ต่อย'], 'big'); add('ShiftLeft', ['Shift', 'โล่'], 'big');
  document.querySelectorAll('.keys span[data-move]:not([hidden])').forEach((n) => { const k = PAD_KEY[n.dataset.k]; if (k) add(k[0], [n.dataset.k, k[1]]); });
  add('Enter', ['Enter', 'ไปต่อ']); add('KeyO', ['O', 'ตั้งค่า']);
}
const padSend = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
const padDown = new Map();
$('#pad').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('[data-c]'); if (!b) return;
  e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} b.classList.add('on'); padDown.set(e.pointerId, b);
  SFX.unlock(); padSend('keydown', b.dataset.c);
});
const padUp = (e) => { const b = padDown.get(e.pointerId); if (!b) return; padDown.delete(e.pointerId); b.classList.remove('on'); padSend('keyup', b.dataset.c); };
['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => $('#pad').addEventListener(t, padUp));
$('#pad').addEventListener('contextmenu', (e) => e.preventDefault());
