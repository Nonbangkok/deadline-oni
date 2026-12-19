import { $, at, rnd, Spring } from './core/util.js';
import { calmMotion } from './core/prefs.js';
import { SFX } from './audio/sfx.js';
import { BEST_KEY, STAGES } from './data.js';
import { el } from './dom.js';

// ======================= state =======================
export const S = { mode: 'idle', stage: 0, code: '', dialV: 0, maxCombo: 0 };
Object.assign(el, { hero: $('#hero'), heroTitle: $('#heroTitle'), fin: $('#fin'), coll: $('#coll'), collBody: $('#collBody'), collTabs: $('#collTabs'), gems: $('#gems'), toasts: $('#toasts') });
export const B = { dy: new Spring(0, 260, 15), sq: new Spring(1, 520, 13), kx: new Spring(0, 600, 10), sc: new Spring(1, 300, 14), warn: new Spring(0, 420, 12), combo: new Spring(1, 480, 12), banner: new Spring(0, 380, 14) };
// screen timers: anyone may start them, the frame loop runs them down
export const screenT = { shake: 0, flash: 0, hurt: 0, banner: 0 };
export const shake = (n) => { screenT.shake = Math.max(screenT.shake, n); };
export const nums = [], held = new Set();

export const stageDef = () => STAGES[S.stage];
export const has = (id) => !!S.own[id];
export const lvl = (id) => S.own[id] || 0;
// owned AND sitting in one of the four weapon slots
export const armed = (id) => has(id) && (S.equip || []).includes(id);
export const bossPt = () => at(el.boss, 0.5, 0.55);
export const log = (t) => el.log.incoming?.(t);
export const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export function readBest() { try { return JSON.parse(localStorage.getItem(BEST_KEY) || 'null'); } catch { return null; } }
export function saveBest(b) { try { localStorage.setItem(BEST_KEY, JSON.stringify(b)); } catch {} }
export function showBest() {
  const b = readBest();
  el.best.textContent = !b ? '' : b.time ? `สถิติผ่านครบ ${STAGES.length} ด่าน ${fmtTime(b.time)}` : `ไปไกลสุดด่าน ${b.far}`;
}
export function noteFar() { const b = readBest() || {}; if (!b.far || S.stage + 1 > b.far) { b.far = S.stage + 1; saveBest(b); } }

export function newCode() {
  let c; do { c = String(Math.floor(rnd(0, 10000))).padStart(4, '0'); } while (c === S.code);
  S.code = c;
  // sometimes the rune is written backwards or only flashes: harder, and it hits harder
  const kinds = ['norm', 'norm', 'rev', 'flash'];
  S.codeKind = S.mode === 'fight' && armed('magic') ? kinds[Math.floor(rnd(0, kinds.length))] : 'norm';
  S.codeShowT = S.codeKind === 'flash' ? 1.4 : 0;
  el.code.textContent = S.codeKind === 'rev' ? [...c].reverse().join('') : c;
  el.codeTag.textContent = { norm: 'พิมพ์รหัสตามนี้', rev: '⇄ พิมพ์กลับหลัง ×1.3', flash: 'จำให้ได้! ×1.3' }[S.codeKind];
  el.codeTag.classList.toggle('special', S.codeKind !== 'norm');
}
// the boss's current pose; re-setting the same one restarts its animation
export function pose(name) { const b = el.boss; delete b.dataset.pose; if (name) { void b.offsetWidth; b.dataset.pose = name; } }
export function replay(node, cls) { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); }
// coins burst out of the boss and arc into the wallet, the counter ticking up as each one lands
export function flyCoins(gain) {
  const from = S.coins - gain, n = Math.min(14, 6 + Math.round(gain / 30));
  const b = el.boss.getBoundingClientRect(), w = el.wallet.getBoundingClientRect();
  const sx = b.left + b.width / 2 - 11, sy = b.top + b.height * 0.55 - 11, tx = w.left + 2, ty = w.top + w.height / 2 - 11;
  for (let i = 0; i < n; i++) {
    const c = document.createElement('span'); c.className = 'coin fly'; document.body.append(c);
    const ox = rnd(-140, 140), oy = rnd(-170, -50);
    const a = c.animate([
      { transform: `translate(${sx}px,${sy}px) scale(.4)` },
      { transform: `translate(${sx + ox}px,${sy + oy}px) scale(1.25)`, offset: 0.4 },
      { transform: `translate(${tx}px,${ty}px) scale(.7)` },
    ], { duration: calmMotion ? 1 : 520, delay: calmMotion ? 0 : i * 35, easing: 'cubic-bezier(.45,0,.6,1)', fill: 'backwards' });
    a.onfinish = () => {
      c.remove();
      el.coins.textContent = i === n - 1 ? S.coins : Math.round(from + gain * (i + 1) / n);
      if (i % 2 === 0) SFX.coin();
      replay(el.wallet, 'bump');
    };
  }
}
