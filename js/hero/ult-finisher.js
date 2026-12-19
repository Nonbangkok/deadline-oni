import { later } from '../core/util.js';
import { SFX } from '../audio/sfx.js';
import { el } from '../dom.js';
import { replay, S, stageDef } from '../state.js';
import { endFight, winStage } from '../game/flow.js';
import { bossArt, heroClone } from './hero.js';

// ======================= ult finisher =======================
let finTimer = 0;
export function finisher() {
  const d = stageDef();
  endFight('ปิดฉากด้วยท่าไม้ตาย!'); S.mode = 'cut'; S.finished = true;
  const f = el.fin, b = bossArt(d.look, d.body, 'p2' + (S.phase >= 3 ? ' p3' : ''));
  b.querySelector('[id^="face-"]').style.display = 'none'; b.querySelector('[id^="hurt-"]').style.display = '';
  f.querySelector('.fin-hero').replaceChildren(heroClone('fin'));
  f.querySelector('.fin-boss').replaceChildren(b);
  f.hidden = false; replay(f, 'play'); document.body.classList.add('cut');
  SFX.ultCharge();
  later(1080, () => { if (S.mode === 'cut') SFX.slash(1); });
  later(1480, () => { if (S.mode === 'cut') { SFX.boom(); SFX.punch(true); } });
  finTimer = later(2500, endFinisher);
}
export function endFinisher() {
  if (S.mode !== 'cut') return;
  clearTimeout(finTimer); el.fin.hidden = true; el.fin.classList.remove('play'); document.body.classList.remove('cut');
  winStage();
}
