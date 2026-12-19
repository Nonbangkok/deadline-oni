import { afterimageDash, animeBolt, at, auraSwirl, brakeDust, burst, capeVortex, dryBrushFangs, focusLines, ignitionFlare, impactRays, inkBurst, kira, kutsunaBolt, later, lines, mechaExhaust, mkEl, pebble, puff, ring, rnd, seamSlash, sfx, shards, smokePlume, splashCrown, starNova, suctionLines, ticks, windRibbon, windSpear, zSlash } from '../core/util.js';
import { calmMotion, fxLite, SET } from '../core/prefs.js';
import { el } from '../dom.js';
import { bossPt, replay, S } from '../state.js';

// ======================= extra spectacle =======================
// a one-frame negative flash, the anime "impact frame"; rationed so it never strobes
let lastIF = 0;
export function impactFrame(force) {
  const now = performance.now();
  if (calmMotion || SET.flash === 'off' || (!force && now - lastIF < 450)) return;
  lastIF = now; el.game.classList.add('ifr'); later(force ? 90 : 60, () => el.game.classList.remove('ifr'));
}
export function screenFlash(kind) { if ((calmMotion || SET.flash === 'off') && kind !== 'hurt') return; const v = el.vfx; v.className = ''; void v.offsetWidth; v.className = kind; }
function zoomPunch() { if (!calmMotion) replay(el.stage, 'zp'); }
export const bossFace = () => at(el.boss, 0.5, 0.36);
export const heroPt = () => at(el.hero, 0.55, 0.5);
const bfx = (cls, html, x, y) => { const n = mkEl('i', 'bfx ' + cls); n.innerHTML = html; n.style.left = `${x}px`; n.style.top = `${y}px`; document.body.append(n); return n; };
export function laserBeam(a, b, { w = 26, ms = 420 } = {}) {
  const n = mkEl('i', 'laser'), dx = b.x - a.x, dy = b.y - a.y;
  n.style.cssText = `left:${a.x}px;top:${a.y}px;width:${Math.hypot(dx, dy)}px;--w:${w}px;--ms:${ms}ms;rotate:${Math.atan2(dy, dx)}rad`;
  document.body.append(n); later(ms + 30, () => n.remove());
}
const METEOR_SVG = '<svg viewBox="0 0 60 96"><path d="M30 0Q48 34 48 58Q30 76 12 58Q12 34 30 0Z" fill="#ff5fa8" stroke="#1d1a4a" stroke-width="3.5" stroke-linejoin="round"/><path d="M30 22Q40 42 39 58Q30 66 21 58Q20 42 30 22Z" fill="#ffd84d"/><rect x="10" y="54" width="40" height="30" rx="4" fill="#fff" stroke="#1d1a4a" stroke-width="3.5"/><path d="M10 57L30 72L50 57" fill="none" stroke="#1d1a4a" stroke-width="3.5" stroke-linejoin="round"/></svg>';
export function meteor(i) {
  if (S.mode !== 'fight') return;
  const p = heroPt(), x = p.x + [-40, 110, -120, 60, 0][i % 5], top = -60;
  const n = bfx('meteor', METEOR_SVG, x, top);
  const a = n.animate([{ transform: 'translate(-50%,-50%) scale(.6)' }, { transform: `translate(-50%,-50%) translate(${p.x - x + rnd(-20, 20)}px,${p.y - top}px) scale(1.1)` }],
    { duration: calmMotion ? 1 : 160, easing: 'cubic-bezier(.5,0,1,1)' });
  a.onfinish = () => n.remove();
}
const JAW_SVG = (top) => `<svg viewBox="0 0 300 130"${top ? '' : ' style="scale:1 -1"'}><path d="M6 124Q10 10 150 6Q290 10 294 124Z" fill="#8f8df7" stroke="#1d1a4a" stroke-width="5" stroke-linejoin="round"/>` +
  `<path d="M24 120L40 160L58 120L76 166L96 120L116 170L138 120L162 170L184 120L204 166L224 120L242 160L262 120L276 150L284 120Z" fill="#fff" stroke="#1d1a4a" stroke-width="4" stroke-linejoin="round" transform="translate(0 -40)"/></svg>`;
export function jaws() {
  if (S.mode !== 'fight' || calmMotion) return;
  const p = heroPt();
  for (const top of [true, false]) {
    const n = bfx('jaw', JAW_SVG(top), p.x, p.y), d = top ? -1 : 1;
    n.animate([{ transform: `translate(-50%,-50%) translate(0,${d * 170}px) scale(1.2)`, opacity: 0 },
      { transform: `translate(-50%,-50%) translate(0,${d * 150}px) scale(1.2)`, opacity: 1, offset: 0.25 },
      { transform: `translate(-50%,-50%) translate(0,${d * 44}px) scale(1)`, opacity: 1, offset: 0.42 },
      { transform: `translate(-50%,-50%) translate(0,${d * 50}px) scale(1)`, opacity: 1, offset: 0.75 },
      { transform: `translate(-50%,-50%) translate(0,${d * 80}px) scale(.9)`, opacity: 0 }], { duration: 330, easing: 'cubic-bezier(.3,.6,.4,1)' }).onfinish = () => n.remove();
  }
}
export function chargeFx() {
  if (calmMotion) return;
  const c = bossPt(), p = heroPt();
  afterimageDash(c.x - 200, c.x + 200, c.y + 40, { w: 140, h: 70, r: 34, life: 0.32 });
  for (let i = 0; i < 4; i++) windSpear(c.x - 260, c.y + rnd(-90, 90), { dir: 1, len: 300, thick: 9, life: 0.26 });
  brakeDust(c.x, c.y + 150, { dir: 1, scale: 1.6 }); brakeDust(c.x, c.y + 150, { dir: -1, scale: 1.6 });
  focusLines(p.x, p.y, { rx: 120, ry: 120, outer: 800, n: 50, life: 0.35 });
}
export const HURT_WORD = { stomp: 'dogon', nova: 'dogon', quake: 'dogon', charge: 'don', bite: 'gachan', laser: 'gigigi', rain: 'bachi', spin: 'zubaan' };
// how each move's blow travels from the boss to you (or your shield)
export const HIT_FX = {
  beam(b, t) { laserBeam(bossFace(), t, { w: 22, ms: 360 }); kutsunaBolt(b.x, b.y + 50, t.x, t.y, { width: 10, life: 0.28 }); burst(t.x, t.y, { r: 60 }); },
  stomp(b, t) { ring(t.x, t.y + 50, { rx: 220, ry: 46, w: 9, life: 0.5 }); for (let i = 0; i < 6; i++) pebble(t.x + rnd(-120, 120), t.y + 50, { size: rnd(7, 12), vy: rnd(-300, -160), drift: 140 }); },
  barrage(b, t, i) { kutsunaBolt(b.x + rnd(-60, 60), b.y + 50, t.x, t.y, { width: 12, life: 0.3 }); windRibbon(t.x - 120, t.y - 30 + i * 20, { len: 200, ang: 0.3, thick: 9, life: 0.3 }); },
  double(b, t) { animeBolt(b.x, b.y + 40, t.x, t.y, { width: 18, color: 'pink', life: 0.32 }); zSlash(t.x, t.y, 220, 60, { life: 0.26 }); },
  rush(b, t, i) { kutsunaBolt(b.x + (i % 2 ? 50 : -50), b.y + 50, t.x, t.y, { width: 11, life: 0.26 }); burst(t.x + rnd(-30, 30), t.y + rnd(-20, 20), { r: 50 }); },
  nova(b, t, i) { if (i === 0) { starNova(t.x, t.y, { r: 170, life: 0.45 }); impactRays(t.x, t.y, { innerR: 80, outerR: 260, life: 0.4 }); ring(t.x, t.y, { rx: 240, ry: 240, w: 10, life: 0.5 }); } },
  rain(b, t) { burst(t.x + rnd(-30, 30), t.y, { r: 66 }); puff(t.x, t.y + 20, { n: 4, size: 16, life: 0.6 }); ignitionFlare(t.x, t.y, { r: 70 }); },
  charge(b, t) { inkBurst(t.x, t.y, { r: 190, spikes: 18, life: 0.4, doubleLayer: true }); for (let i = 0; i < 3; i++) windSpear(t.x - 240, t.y + rnd(-60, 60), { dir: 1, len: 260, thick: 8 }); },
  spin(b, t, i) { windRibbon(b.x, b.y + 40, { len: Math.hypot(t.x - b.x, t.y - b.y), ang: Math.atan2(t.y - b.y, t.x - b.x), curl: i % 2 ? -1 : 1, thick: 16, life: 0.4 }); capeVortex(t.x, t.y, { dir: i % 2 ? -1 : 1, scale: 1.4, life: 0.34 }); },
  quake(b, t, i) { ring(t.x, t.y + 50, { rx: 260 + i * 60, ry: 52, w: 11, life: 0.55 }); ring(t.x, t.y + 50, { rx: 150, ry: 30, w: 7, life: 0.4 }); for (let k = 0; k < 8; k++) pebble(t.x + rnd(-180, 180), t.y + 50, { size: rnd(8, 14), vy: rnd(-360, -180), drift: 160 }); replay(el.game, 'quake'); },
  laser(b, t, i) { const f = bossFace(); if (i === 0) laserBeam(f, t, { w: 40, ms: 560 }); ignitionFlare(t.x + rnd(-20, 20), t.y + rnd(-20, 20), { r: 60 }); ignitionFlare(f.x, f.y, { r: 40 }); },
  bite(b, t) { dryBrushFangs(t.x - 70, t.y, 170, { dir: 1, len: 150 }); dryBrushFangs(t.x + 70, t.y, 170, { dir: -1, len: 150 }); },
};
// the wind-up gets its own tell so you can read the move before the text
export const TELL = {
  rain(c) { const p = heroPt(); smokePlume(p.x - 80, p.y - 300, { ang: 0, len: 160, headR: 46, life: 1.4 }); smokePlume(p.x + 80, p.y - 320, { ang: Math.PI, len: 160, headR: 40, life: 1.4 }); },
  charge(c) { brakeDust(c.x - 60, c.y + 150, { dir: -1, scale: 1.3, life: 0.8 }); lines(c.x, c.y + 120, { n: 8, dir: -Math.PI / 2, len: 60, spread: 160, life: 0.5 }); },
  spin(c) { auraSwirl(c.x, c.y + 30, 170, { life: 1.2 }); },
  quake(c) { for (let i = 0; i < 6; i++) pebble(c.x + rnd(-150, 150), c.y + 160, { size: rnd(6, 10), vy: rnd(-140, -60), drift: 40, life: 0.9 }); },
  laser(c) { const f = bossFace(); suctionLines(f.x, f.y, 120, 120, { n: 28, len: 70, life: 0.8 }); ignitionFlare(f.x, f.y, { r: 90, life: 0.4 }); },
  bite(c) { const p = heroPt(); dryBrushFangs(p.x, p.y - 140, 110, { dir: 1, len: 90, life: 0.5 }); },
  nova(c) { auraSwirl(c.x, c.y + 30, 200, { life: 1.4 }); },
  stomp(c) { lines(c.x, c.y - 120, { n: 6, dir: -Math.PI / 2, len: 70, spread: 140, life: 0.5 }); },
};
// what each of your attacks adds on top of its own hit
const SRC_FX = {
  punch(x, y, dmg, o) { windSpear(x - 150, y + rnd(-14, 14), { dir: 1, len: 150, thick: 6, life: 0.2 }); if (o.crit) { ignitionFlare(x, y, { r: 90 }); ring(x, y, { rx: 90, ry: 90, w: 6, life: 0.3 }); } },
  slash(x, y, dmg, o) { seamSlash(x, y, 220 + dmg * 2, { life: 0.2 }); shards(x, y, { n: 6, speed: 260 }); if (o.heavy) { zSlash(x, y - 30, 320, 90, { life: 0.3 }); focusLines(x, y, { rx: 140, ry: 140, outer: 800, n: 48, life: 0.35 }); } },
  magic(x, y, dmg) { starNova(x, y, { r: 90 + dmg * 0.4, life: 0.42 }); auraSwirl(x, y + 20, 140, { life: 0.7 }); kira(x - 90, y - 50, { r: 14 }); kira(x + 100, y - 20, { r: 12 }); },
  dial(x, y, dmg) { mechaExhaust(x, y + 60, 130); afterimageDash(x - 300, x, y, { w: 110, h: 52, r: 26, life: 0.3 }); ignitionFlare(x, y, { r: 80 + dmg * 0.2 }); },
  gun(x, y) { ignitionFlare(x, y, { r: 46, life: 0.18 }); ticks(x, y, { n: 5, r: 18, len: 12 }); },
  bow(x, y, dmg) { windSpear(x - 200, y, { dir: 1, len: 200, thick: 7, life: 0.24 }); if (dmg >= 50) starNova(x, y, { r: 80, life: 0.34 }); },
  bomb(x, y, dmg) { smokePlume(x, y, { ang: -Math.PI / 2, len: 120, headR: 40, life: 0.8 }); ignitionFlare(x, y, { r: 100 }); splashCrown(x, y + 40, { w: 160, h: 70 }); },
  combo(x, y) { starNova(x, y, { r: 150, life: 0.45 }); for (let i = 0; i < 4; i++) kira(x + rnd(-140, 140), y + rnd(-100, 60), { r: rnd(10, 18) }); },
  ult(x, y) { impactFrame(true); screenFlash('white'); ring(x, y, { rx: 300, ry: 300, w: 12, life: 0.6 }); focusLines(x, y, { rx: 200, ry: 200, outer: 1100, n: 80, life: 0.6 }); },
  counter(x, y) { ring(x, y, { rx: 120, ry: 120, w: 8, life: 0.4 }); starNova(x, y, { r: 110, life: 0.4 }); },
  reflect(x, y) { ring(x, y, { rx: 90, ry: 90, w: 6, life: 0.35 }); },
};
export function hitJuice(dmg, o) {
  if (fxLite()) return;
  const c = bossPt(), x = c.x + rnd(-70, 70), y = c.y + rnd(-60, 40), big = o.crit || o.heavy || dmg >= 40;
  SRC_FX[o.src]?.(x, y, dmg, o);
  if (big) {
    impactRays(x, y, { innerR: 50 + dmg * 0.3, outerR: 160 + Math.min(260, dmg * 1.2), life: 0.32 });
    for (let i = 0, n = 3 + Math.min(6, Math.floor(dmg / 25)); i < n; i++) pebble(x + rnd(-30, 30), y + rnd(-20, 20), { size: rnd(6, 11), vy: rnd(-300, -140), drift: 180, life: 0.8 });
  }
  if (dmg >= 60 || (o.heavy && o.crit)) { impactFrame(); zoomPunch(); screenFlash('white'); }
}
export function comboBlast(n) {
  if (fxLite()) return;
  const c = bossPt();
  starNova(c.x, c.y, { r: 160 + Math.min(n, 60) * 2, life: 0.5 }); ring(c.x, c.y, { rx: 260, ry: 260, w: 9, life: 0.5 });
  sfx(n >= 30 ? 'dododo' : 'kiraan', c.x + 140, c.y - 170, { size: 130, life: 0.7 });
  el.combo.classList.remove('boom'); void el.combo.offsetWidth; el.combo.classList.add('boom');
}
export function fireworks(n) {
  if (fxLite()) return;
  for (let k = 0; k < n; k++) later(300 + k * 200, () => {
    if (S.mode !== 'won' && S.mode !== 'shop') return;
    const p = at(el.stage, rnd(0.12, 0.88), rnd(0.12, 0.7));
    (k % 2 ? starNova : inkBurst)(p.x, p.y, { r: rnd(80, 130), life: 0.45 });
    ring(p.x, p.y, { rx: 120, ry: 120, w: 6, life: 0.5 }); kira(p.x + rnd(-60, 60), p.y + rnd(-60, 60), { r: 14 });
  });
}
