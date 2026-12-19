import { mkEl } from '../core/util.js';
import { BODY } from '../data.js';
import { el } from '../dom.js';
import { S } from '../state.js';
import { META } from '../ui/collection.js';

// ======================= the hero =======================
// a short pose per weapon; between poses the frame loop holds guard, the ult charge or the knock-out
export const HERO_SRC = { punch: 'punch', slash: 'slash', magic: 'magic', dial: 'dial', combo: 'combo', counter: 'counter' };
const HERO_VARS = { punch: 6, dial: 4, slash: 5, gun: 3, bow: 3, bomb: 3, magic: 3, freeze: 3, combo: 2 };
const HERO_CHAIN = new Set(['punch', 'dial', 'slash']);
const heroTurn = {};
let heroLast = '', heroLastT = 0, heroV = 1;
const HERO_MS = { punch: 300, dial: 220, slash: 440, magic: 620, gun: 160, bow: 520, bomb: 520, freeze: 660, combo: 520, ult: 900, counter: 520, hurt: 460, cheer: 1500 };
let heroUntil = 0;
export function heroAct(a) {
  const h = el.hero, now = performance.now();
  // a hit landing right after the move that threw it keeps the same pose going
  if (a && a === heroLast && now - heroLastT < 90 && h.dataset.act === a) { heroUntil = now + (HERO_MS[a] || 400); return; }
  delete h.dataset.act;
  if (!a) { heroUntil = 0; heroLast = ''; return; }
  const n = HERO_VARS[a] || 1;
  if (HERO_CHAIN.has(a)) heroV = a === heroLast && now - heroLastT < 900 ? heroV % n + 1 : 1;
  else heroV = heroTurn[a] = (heroTurn[a] || 0) % n + 1;
  heroLast = a; heroLastT = now;
  void h.offsetWidth; h.dataset.act = a; h.dataset.v = heroV;
  heroUntil = now + (HERO_MS[a] || 400);
}
export function heroRest(now) {
  if (now < heroUntil) return;
  const want = S.mode === 'fight' ? (S.stance?.type === 'ult' ? 'ultc' : S.shield ? 'guard' : '') : S.heroKO ? 'ko' : '';
  if ((el.hero.dataset.act || '') !== want) { if (want) el.hero.dataset.act = want; else delete el.hero.dataset.act; }
}
export function heroClone(act, skin = META.skin) {
  const w = mkEl('div', 'heroart'); w.dataset.skin = skin; if (act) w.dataset.act = act;
  w.innerHTML = el.hero.innerHTML; return w;
}
// a copy of the boss drawing for thumbnails and the cutscene, ids renamed so clip paths stay its own
let artN = 0;
export function bossArt(look, body, cls = '') {
  const k = ++artN, w = mkEl('div', ('bossart ' + cls).trim());
  w.dataset.look = look;
  w.innerHTML = el.boss.querySelector('svg').outerHTML.replace(/id="([\w-]+)"/g, `id="$1-a${k}"`).replace(/url\(#([\w-]+)\)/g, `url(#$1-a${k})`);
  const svg = w.firstElementChild; svg.removeAttribute('role'); svg.removeAttribute('aria-label'); svg.setAttribute('aria-hidden', 'true');
  for (const id of ['bodySh', 'body', 'bodyIn', 'bodyLine', 'bodyClipP']) svg.querySelector(`#${id}-a${k}`)?.setAttribute('d', BODY[body]);
  svg.querySelector(`#face-a${k}`).style.display = ''; svg.querySelector(`#hurt-a${k}`).style.display = 'none';
  return w;
}
