import { at, inkBurst, later, lines, mkEl, rnd, sfx, yutaponCubes } from '../core/util.js';
import { SFX } from '../audio/sfx.js';
import { B, bossPt, log, pose, replay, S, shake } from '../state.js';
import { floatNum, hitBoss } from '../combat/hit.js';
import { setAlert } from '../combat/boss-attack.js';
import { busyNote, canAct, handsBusy, needs } from '../combat/moves.js';
import { BOMB } from './common.js';
import { closeMini, MINI, miniBar, openMini } from './popup.js';
import { endStance, STANCE, startStance } from './stance.js';
import { chipHurt } from './cards.js';
import { breakCast } from '../boss/gimmicks.js';
import { heroAct } from '../hero/hero.js';

// ---- bombs: they rain down three lanes, swat each one back at the boss ----
const LANE_KEYS = ['KeyA', 'KeyS', 'KeyD'];
export function startBomb() {
  if (!canAct() || !needs('bomb', 'ระเบิด')) return;
  if (S.bombCd > 0) { floatNum(`เตรียมระเบิดอีก ${S.bombCd.toFixed(1)} วิ`, 'note'); SFX.nope(); return; }
  if (handsBusy()) { busyNote(); return; }
  const box = openMini('bomb', 'ระเบิด · ปากลับใส่อสูร', 'B', 'ระเบิดตกลงมา 3 เลน · กด A S D ตอนลูกอยู่ในแถบชมพู · กดมั่วเลนนั้นจะติดชั่วครู่');
  const lanes = mkEl('div', 'blanes');
  const L = LANE_KEYS.map((k) => {
    const col = mkEl('div', 'bcol'), n = mkEl('div', 'blane');
    n.append(mkEl('span', 'kick')); col.append(n, mkEl('kbd', '', k.slice(3))); lanes.append(col);
    return { n, lock: 0 };
  });
  box.append(lanes);
  // one at a time to start, then a pair that lands together
  const drops = []; let t = 0.25;
  for (let i = 0; i < BOMB.n; i++) {
    let lane = Math.floor(rnd(0, 3));
    if (i === 4) lane = (drops[3].lane + 1 + Math.floor(rnd(0, 2))) % 3;
    drops.push({ at: t, lane, y: 0, state: 'wait', n: null });
    if (i !== 3) t += rnd(0.28, 0.4);
  }
  const span = drops[BOMB.n - 1].at + BOMB.fall * 1.06 + 0.15;
  startStance('bomb', { L, drops, clock: 0, hits: 0, perfect: 0, time: span, span });
  SFX.clank();
}
STANCE.bomb = {
  key(st, code) {
    const li = LANE_KEYS.indexOf(code); if (li < 0) return;
    const lane = st.L[li]; if (lane.lock > 0) return;
    const d = st.drops.filter((o) => o.state === 'fall' && o.lane === li && o.y >= BOMB.good[0] && o.y <= BOMB.good[1]).sort((a, b) => b.y - a.y)[0];
    if (!d) { lane.lock = 0.3; lane.n.classList.add('lock'); SFX.nope(); return; }
    const pf = d.y >= BOMB.perfect[0] && d.y <= BOMB.perfect[1];
    d.state = 'sent'; st.hits++; if (pf) st.perfect++;
    const p = at(d.n), c = bossPt(), tx = c.x + rnd(-90, 90), ty = c.y + rnd(-90, 40);
    d.n.classList.add('fly'); later(220, () => d.n.remove());
    replay(lane.n, 'hit'); heroAct('bomb'); SFX.clank();
    lines(p.x, p.y, { n: 4, dir: Math.atan2(ty - p.y, tx - p.x), len: 50, spread: 14, life: 0.2 });
    MINI.hint.textContent = pf ? 'เป๊ะ! ระเบิดลูกใหญ่' : 'ปาโดน!';
    later(170, () => bombBlast(tx, ty, pf ? BOMB.perfectDmg : BOMB.dmg, pf));
  },
  step(st, dt) {
    st.clock += dt; st.time -= dt; miniBar(st.time / st.span);
    for (const l of st.L) if (l.lock > 0) { l.lock -= dt; if (l.lock <= 0) l.n.classList.remove('lock'); }
    for (const d of st.drops) {
      if (d.state === 'wait' && st.clock >= d.at) { d.state = 'fall'; d.n = mkEl('i', 'bb'); st.L[d.lane].n.append(d.n); }
      if (d.state !== 'fall') continue;
      d.y += dt / BOMB.fall;
      d.n.style.top = `${Math.min(1, d.y) * 100}%`;
      d.n.classList.toggle('hot', d.y >= BOMB.good[0]);
      if (d.y >= 1.04) {
        d.state = 'boom'; const p = at(d.n); d.n.remove();
        inkBurst(p.x, p.y, { r: 60, spikes: 10, life: 0.25 }); SFX.thud(); MINI.hint.textContent = 'หลุดมือ! บึ้มใส่ตัวเอง';
        chipHurt(BOMB.self); if (S.stance !== st) return;
      }
    }
    if (st.drops.every((d) => d.state !== 'wait' && d.state !== 'fall')) endStance();
  },
  end(st, cancel) {
    S.bombCd = cancel ? BOMB.cd / 2 : BOMB.cd;
    MINI.hint.textContent = `ปาโดน ${st.hits} จาก ${BOMB.n} ลูก${st.perfect ? ` · เป๊ะ ${st.perfect}` : ''}`;
    closeMini('bomb', cancel ? 0 : 600);
    if (!cancel) log(`ระเบิด: ปาโดน ${st.hits}/${BOMB.n} ลูก`);
  },
};
function bombBlast(x, y, dmg, big) {
  inkBurst(x, y, { r: big ? 150 : 110, spikes: 14, doubleLayer: big, life: 0.34 }); yutaponCubes(x, y, { n: big ? 12 : 7, speed: 300, size: 14 });
  sfx('dogon', x, y - 100, { size: big ? 140 : 110, life: 0.6 });
  SFX.boom(); shake(big ? 11 : 7);
  if (S.mode !== 'fight') return;
  if (S.cast) breakCast('ระเบิด');
  // a blast while the boss winds up knocks the attack out of it
  if (S.warned && !S.qte) {
    S.warned = false; S.clock = 0; setAlert(false); B.sc.to = 1; pose('');
    floatNum('ขัดจังหวะ!', 'crit'); log('ระเบิดขัดจังหวะการโจมตี!');
  }
  hitBoss(dmg, { src: 'bomb', heavy: big });
}
