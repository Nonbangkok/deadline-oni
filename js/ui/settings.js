import { $, mkEl } from '../core/util.js';
import { SET, SET_KEY, updateMotion } from '../core/prefs.js';
import { SFX } from '../audio/sfx.js';
import { held } from '../state.js';
import { applyPad } from '../input/touch-pad.js';

// ======================= settings =======================
const SET_ROWS = [
  { k: 'fx', name: 'เอฟเฟกต์', opts: [['full', 'เต็มที่'], ['lite', 'เบาลง'], ['off', 'น้อยสุด']] },
  { k: 'shake', name: 'จอสั่น', opts: [['1', 'เต็ม'], ['0.5', 'ครึ่ง'], ['0', 'ปิด']] },
  { k: 'flash', name: 'แฟลชและจอกลับสี', opts: [['on', 'เปิด'], ['off', 'ปิด']] },
  { k: 'music', name: 'เพลง', opts: [['0', 'ปิด'], ['0.25', '25%'], ['0.5', '50%'], ['0.75', '75%'], ['1', '100%']] },
  { k: 'sfx', name: 'เสียงเอฟเฟกต์', opts: [['0', 'ปิด'], ['0.25', '25%'], ['0.5', '50%'], ['0.75', '75%'], ['1', '100%']] },
  { k: 'touch', name: 'ปุ่มบนจอ', opts: [['auto', 'อัตโนมัติ'], ['on', 'เปิด'], ['off', 'ปิด']] },
];
export const SETS = { open: false, row: 0 };
export function applySettings() {
  updateMotion();
  document.body.classList.toggle('noshake', SET.shake === '0');
  document.body.classList.toggle('noflash', SET.flash === 'off');
  SFX.setVol(); applyPad();
  try { localStorage.setItem(SET_KEY, JSON.stringify(SET)); } catch {}
}
function renderSettings() {
  const box = $('#setRows'); box.innerHTML = '';
  SET_ROWS.forEach((r, i) => {
    const row = mkEl('div', 'setrow' + (i === SETS.row ? ' on' : '')); row.dataset.i = i;
    const seg = mkEl('div', 'seg');
    r.opts.forEach(([v, t]) => { const b = mkEl('button', v === SET[r.k] ? 'sel' : '', t); b.type = 'button'; b.dataset.v = v; seg.append(b); });
    row.append(mkEl('span', 'nm', r.name), seg); box.append(row);
  });
}
export function openSettings() { SETS.open = true; $('#settings').hidden = false; renderSettings(); held.clear(); SFX.engineStop(); }
function closeSettings() { SETS.open = false; $('#settings').hidden = true; }
export function setKey(k) {
  const r = SET_ROWS[SETS.row];
  if (k === 'KeyW' || k === 'ArrowUp') SETS.row = (SETS.row + SET_ROWS.length - 1) % SET_ROWS.length;
  else if (k === 'KeyS' || k === 'ArrowDown') SETS.row = (SETS.row + 1) % SET_ROWS.length;
  else if (/^(KeyA|KeyD|ArrowLeft|ArrowRight)$/.test(k)) {
    const i = r.opts.findIndex(([v]) => v === SET[r.k]), d = /KeyD|ArrowRight/.test(k) ? 1 : -1;
    SET[r.k] = r.opts[Math.max(0, Math.min(r.opts.length - 1, i + d))][0]; applySettings(); SFX.tick(4);
  } else if (/^(KeyO|Escape|Enter)$/.test(k)) { closeSettings(); return; }
  renderSettings();
}
$('#setRows').addEventListener('click', (e) => {
  const b = e.target.closest('button'), row = e.target.closest('.setrow'); if (!b || !row) return;
  SETS.row = +row.dataset.i; SET[SET_ROWS[SETS.row].k] = b.dataset.v; applySettings(); renderSettings();
});
$('#settings').addEventListener('click', (e) => { if (e.target.id === 'settings') closeSettings(); });
$('#setBtn').addEventListener('click', () => (SETS.open ? closeSettings() : openSettings()));
