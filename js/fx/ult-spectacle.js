import { $, afterimageDash, at, burst, dryBrushFangs, focusLines, ignitionFlare, impactRays, kira, kutsunaBolt, later, mkEl, pebble, ring, rnd, seamSlash, shards, starNova, suctionLines, windRibbon, zSlash } from '../core/util.js';
import { calmMotion, fxLite } from '../core/prefs.js';
import { SFX } from '../audio/sfx.js';
import { el } from '../dom.js';
import { bossPt, replay, S, shake, stageDef } from '../state.js';
import { bossFace, heroPt, impactFrame, jaws, laserBeam, meteor, screenFlash } from './spectacle.js';
import { bossArt, heroClone } from '../hero/hero.js';

// ======================= boss ultimate spectacle =======================
let cutT = 0;
export function cutIn(who, small, big) {
  const n = $('#bcut'), d = stageDef();
  n.dataset.who = who;
  n.querySelector('.bc-art').replaceChildren(who === 'boss' ? bossArt(d.look, d.body, (S.phase >= 2 ? 'p2' : '') + (S.phase >= 3 ? ' p3' : '')) : heroClone('fin'));
  n.querySelector('small').textContent = small; n.querySelector('b').textContent = big;
  n.hidden = false; n.classList.remove('play'); void n.offsetWidth; n.classList.add('play');
  clearTimeout(cutT); cutT = later(who === 'boss' ? 1500 : 950, () => { n.hidden = true; n.classList.remove('play'); });
  if (who === 'boss') { later(120, () => { SFX.boom(); shake(10); }); later(1350, () => SFX.slash(1)); }
  else SFX.slash(1);
}
export function ultCharging(q, real) {
  if (fxLite() || !$('#bcut').hidden) return;
  shake(q.phase === 'charge' ? 3 : 2);
  if ((q.fxT -= real) > 0) return;
  q.fxT = q.phase === 'charge' ? 0.22 : 0.34;
  const c = bossPt();
  suctionLines(c.x, c.y - 60, 220, 220, { n: 20, len: 70, life: 0.4 });
  for (let i = 0; i < 3; i++) pebble(c.x + rnd(-260, 260), c.y + 170, { size: rnd(6, 12), vy: rnd(-260, -120), drift: 30, life: 1 });
  if (Math.random() < 0.35) kutsunaBolt(c.x + rnd(-200, 200), c.y - 200, c.x, c.y - 120, { width: 6, branches: 1, life: 0.2 });
}
let orb = null;
export function dropOrb() { orb?.remove(); orb = null; }
export function makeOrb() {
  orb?.remove(); if (calmMotion) { orb = null; return; }
  const o = at(el.boss, 0.5, 0.02);
  orb = mkEl('i', 'uorb'); orb.style.left = `${o.x}px`; orb.style.top = `${o.y}px`; orb.style.setProperty('--s', 0.4);
  document.body.append(orb);
}
export function growOrb(f) { if (orb) orb.style.setProperty('--s', (0.4 + Math.min(1, f) * 1.3).toFixed(3)); }
export function orbPush() { if (orb) replay(orb, 'push'); }
export function throwOrb() {
  if (!orb) return 0;
  const n = orb, p = heroPt(), r = n.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; orb = null;
  n.animate([{ translate: '0 0' }, { translate: `${p.x - x}px ${p.y - y}px`, scale: 0.6 }], { duration: 280, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' }).onfinish = () => n.remove();
  for (let i = 0; i < 3; i++) later(i * 70, () => windRibbon(x, y, { len: Math.hypot(p.x - x, p.y - y), ang: Math.atan2(p.y - y, p.x - x), thick: 18 - i * 4, life: 0.35 }));
  return 280;
}
function shatterOrb() {
  if (!orb) return; const r = orb.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  orb.remove(); orb = null;
  shards(x, y, { n: 24, speed: 420, size: 9 }); burst(x, y, { r: 130 }); ring(x, y, { rx: 200, ry: 200, w: 9, life: 0.45 });
  for (let i = 0; i < 5; i++) kira(x + rnd(-120, 120), y + rnd(-90, 90), { r: rnd(10, 18) });
}
// each boss's ultimate lands its own way
const ULT_STYLE = { oni: 'quake', wall: 'quake', clock: 'quake', slime: 'meteor', queen: 'meteor', robot: 'laser', mirror: 'laser', cyclops: 'laser', ghost: 'bite', bug: 'bite', meet: 'nova', final: 'all' };
export function ultStrike(d, progress) {
  if (calmMotion) return;
  const p = heroPt(), c = bossPt(), st = ULT_STYLE[d.look] || 'nova', all = st === 'all', soft = progress > 0.5;
  impactFrame(true); screenFlash(soft ? 'hurt' : 'white');
  [0, 130, 260].forEach((t, i) => later(t, () => ring(p.x, p.y, { rx: 150 + i * 110, ry: 150 + i * 110, w: 12 - i * 3, life: 0.55 })));
  starNova(p.x, p.y, { r: 230, life: 0.5 }); impactRays(p.x, p.y, { innerR: 90, outerR: 420, life: 0.5 });
  for (let i = 0; i < 14; i++) pebble(p.x + rnd(-200, 200), p.y + 40, { size: rnd(8, 15), vy: rnd(-420, -200), drift: 240, life: 1 });
  if (st === 'meteor' || all) for (let i = 0; i < (all ? 6 : 10); i++) later(i * 55, () => meteor(i));
  if (st === 'laser' || all) { laserBeam(bossFace(), p, { w: 80, ms: 800 }); for (let i = 0; i < 4; i++) later(i * 120, () => ignitionFlare(p.x + rnd(-40, 40), p.y + rnd(-30, 30), { r: 110 })); }
  if (st === 'quake' || all) { replay(el.game, 'quake'); later(330, () => replay(el.game, 'quake')); ring(p.x, p.y + 50, { rx: 420, ry: 80, w: 14, life: 0.7 }); }
  if (st === 'bite' || all) { jaws(); later(140, () => { dryBrushFangs(p.x - 90, p.y, 220, { dir: 1, len: 190 }); dryBrushFangs(p.x + 90, p.y, 220, { dir: -1, len: 190 }); }); }
  if (st === 'nova' || all) for (let i = 0; i < 7; i++) kutsunaBolt(c.x + rnd(-150, 150), c.y + 30, p.x + rnd(-80, 80), p.y + rnd(-50, 50), { width: 12, branches: 2, life: 0.4 });
  later(200, () => { shake(26); });
}
export function counterFx(c) {
  shatterOrb();
  if (calmMotion) return;
  cutIn('hero', 'สวนกลับ!', 'ตอบโต้ท่าไม้ตาย');
  impactFrame(true); screenFlash('pink');
  afterimageDash(c.x - 360, c.x + 120, c.y, { w: 150, h: 70, r: 34, life: 0.4 });
  [[0, 300, 90], [90, 340, 70], [180, 380, 110]].forEach(([t, w, h], i) => later(t, () => {
    zSlash(c.x + rnd(-40, 40), c.y + (i - 1) * 50, w, h, { life: 0.3 }); seamSlash(c.x, c.y + (i - 1) * 60, w + 80, { life: 0.2 }); SFX.slash(0.7 + i * 0.15);
  }));
  later(300, () => { focusLines(c.x, c.y, { rx: 170, ry: 170, outer: 1100, n: 80, life: 0.6 }); ring(c.x, c.y, { rx: 320, ry: 320, w: 12, life: 0.6 }); shake(18); });
}
