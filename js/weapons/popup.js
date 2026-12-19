import { $, later } from '../core/util.js';
import { replay } from '../state.js';
import { icon } from '../art/items.js';

// ---- the popup in the middle of the stage: every weapon's minigame plays here ----
export const MINI = { el: $('#mini'), name: $('#miniName'), key: $('#miniKey'), ico: $('#miniIco'), body: $('#miniBody'), bar: $('#miniBar'), hint: $('#miniHint'), who: '', tok: 0 };
export function openMini(id, name, key, hint, timed = true) {
  MINI.tok++; MINI.who = id;
  MINI.el.dataset.w = id; MINI.el.classList.remove('out');
  MINI.name.textContent = name; MINI.key.textContent = key; MINI.hint.textContent = hint;
  MINI.ico.innerHTML = icon(id, 'icon micon');
  MINI.bar.hidden = !timed; miniBar(1);
  MINI.body.replaceChildren();
  MINI.el.hidden = false; replay(MINI.el, 'in');
  return MINI.body;
}
export function miniBar(f) { const v = Math.max(0, Math.min(1, f)); MINI.bar.querySelector('i').style.width = `calc(${v * 100}% - ${v ? 6 : 0}px)`; }
// with a delay the result stays readable a moment; a newer popup cancels the hide
export function closeMini(id, delay = 0) {
  if (id && MINI.who !== id) return;
  const tok = ++MINI.tok; MINI.who = '';
  const hide = () => { if (tok !== MINI.tok) return; MINI.el.hidden = true; MINI.el.classList.remove('out'); MINI.body.replaceChildren(); };
  if (!delay) return hide();
  MINI.el.classList.add('out'); later(delay, hide);
}
