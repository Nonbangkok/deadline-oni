import { at, burst, impactRays, inkBurst, later, puff, rnd, sfx, suctionLines } from '../core/util.js';
import { SFX } from '../audio/sfx.js';
import { ARROW_ALIAS } from '../data.js';
import { el } from '../dom.js';
import { armed, B, bossPt, log, pose, replay, S, shake, stageDef } from '../state.js';
import { showBanner } from '../game/stages.js';
import { floatNum, hitBoss } from '../combat/hit.js';
import { closeMini } from '../weapons/popup.js';
import { releaseSlash } from '../weapons/sword.js';
import { endUlt } from '../weapons/ultimate.js';
import { loseStars } from '../weapons/cards.js';
import { lose } from '../game/flow.js';
import { heroAct } from '../hero/hero.js';
import { closeQte } from './ult-qte.js';
import { updatePhp, updateUlt } from '../ui/hud.js';

// ======================= enemy events: something rushes you =======================
function eventHurt(mult) {
  const d = stageDef(), dmg = Math.round(d.dmg * mult * (S.phase >= 2 ? 1.2 : 1));
  const p = at(el.phpBar, 0.5, 0.5);
  inkBurst(p.x, p.y, { r: 100, spikes: 12, life: 0.3 }); sfx('bachi', p.x, p.y - 80, { size: 110, life: 0.5 });
  SFX.hurt(); replay(el.player, 'ouch'); heroAct('hurt'); shake(9);
  S.php = Math.max(0, S.php - dmg); S.combo = 0; S.comboT = 0; S.hitTaken++; loseStars();
  updatePhp();
  if (S.php <= 0) lose();
}
const mk = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };
export const EVENTS = {
  dash: {
    title: 'อสูรพุ่งชน!', hint: 'กด W / S ย้ายเลน หลบก่อนอสูรพุ่งมา', live: true,
    open(q, box) {
      q.n = 3; q.done = 0; q.dodged = 0; q.lane = 1; q.aimT = Math.max(0.6, 1.0 - S.stage * 0.04);
      q.sub = 'aim'; q.subT = q.aimT; q.target = q.lane;
      q.time = q.n * (q.aimT + 0.35) + 0.6;
      const lanes = mk('div', 'lanes');
      for (let i = 0; i < 3; i++) { const l = mk('div', 'lane'); l.dataset.k = `Lane${i}`; l.append(mk('span', 'me'), mk('span', 'rush')); lanes.append(l); }
      box.append(lanes); q.lanes = [...lanes.children];
    },
    key(q, c) {
      c = ARROW_ALIAS[c] || c;
      if (c === 'KeyW') q.lane = Math.max(0, q.lane - 1);
      else if (c === 'KeyS') q.lane = Math.min(2, q.lane + 1);
      else if (c.startsWith('Lane')) q.lane = +c.slice(4);
      else return;
      SFX.tick(q.lane);
    },
    step(q, dt) {
      q.subT -= dt;
      if (q.sub === 'aim' && q.subT <= 0) { q.sub = 'rush'; q.subT = 0.35; SFX.rev(1); }
      else if (q.sub === 'rush' && q.subT <= 0) {
        if (q.lane === q.target) eventHurt(0.6); else { q.dodged++; floatNum('หลบ!', 'heal'); SFX.miss(); }
        if (!S.qte) return;
        q.done++;
        if (q.done >= q.n) return finishEvent(q.dodged / q.n);
        q.sub = 'aim'; q.subT = q.aimT;
        q.target = Math.random() < 0.7 ? q.lane : Math.floor(rnd(0, 3));
      }
      q.lanes.forEach((l, i) => {
        l.classList.toggle('mine', i === q.lane);
        l.classList.toggle('aim', i === q.target);
        l.classList.toggle('go', q.sub === 'rush' && i === q.target);
        if (q.sub === 'rush' && i === q.target) l.lastChild.style.left = `${(q.subT / 0.35) * 100}%`;
      });
    },
    progress: (q) => q.dodged / q.n,
  },
  minions: {
    title: 'ลูกน้องบุก!', hint: 'พิมพ์ตัวอักษรบนตัวลูกน้องก่อนมันถึงตัวเรา', live: true,
    open(q, box) {
      q.n = 5 + Math.floor(S.stage / 2); q.travel = Math.max(2.0, 3.0 - S.stage * 0.12); q.gap = 0.55; q.clock = 0; q.killed = 0;
      const letters = 'ASDFGHJKL';
      q.list = Array.from({ length: q.n }, (_, i) => ({ ch: letters[Math.floor(rnd(0, letters.length))], at: i * q.gap, x: 0.95, state: 'wait', n: null }));
      q.time = (q.n - 1) * q.gap + q.travel + 0.5;
      q.track = mk('div', 'track'); q.track.append(mk('span', 'zone'), mk('span', 'me'));
      box.append(q.track);
    },
    key(q, c) {
      const m = /^Key([A-Z])$/.exec(c); if (!m) return;
      const t = q.list.filter((o) => o.state === 'walk' && o.ch === m[1]).sort((a, b) => a.x - b.x)[0];
      if (!t) { SFX.nope(); return; }
      t.state = 'dead'; q.killed++;
      const p = at(t.n); burst(p.x, p.y, { r: 36, life: 0.25 }); puff(p.x, p.y, { n: 3, size: 10 });
      t.n.remove(); SFX.punch(false);
      this.check(q);
    },
    check(q) { if (q.list.every((o) => o.state === 'dead' || o.state === 'hit')) finishEvent(q.killed / q.n); },
    step(q, dt) {
      q.clock += dt;
      for (const o of q.list) {
        if (o.state === 'wait' && q.clock >= o.at) {
          o.state = 'walk'; o.n = mk('div', 'mob'); o.n.append(mk('kbd', '', o.ch), mk('i')); o.n.dataset.k = `Key${o.ch}`; q.track.append(o.n);
        }
        if (o.state !== 'walk') continue;
        o.x -= dt / q.travel;
        o.n.style.left = `${Math.max(0, o.x) * 100}%`;
        if (o.x <= 0.04) { o.state = 'hit'; o.n.remove(); eventHurt(0.45); if (!S.qte) return; this.check(q); if (!S.qte) return; }
      }
    },
    progress: (q) => q.killed / q.n,
  },
  rally: {
    title: 'ตีลูกสะท้อน!', hint: 'กด Space ตอนลูกเข้าช่องชมพู · ตีกลับให้ครบ 3 ครั้ง', live: true,
    open(q, box) {
      q.need = 3; q.ret = 0; q.dir = -1; q.x = 1; q.speed = 1 / Math.max(0.65, 1.05 - S.stage * 0.04); q.lock = 0;
      q.time = 12;
      q.track = mk('div', 'track'); q.track.dataset.k = 'Space';
      q.track.append(mk('span', 'zone'), mk('span', 'me'), q.ball = mk('span', 'ball'), q.cnt = mk('b', 'cnt', '0 / 3'));
      box.append(q.track);
    },
    key(q, c) {
      if (c !== 'Space' && c !== 'KeyJ') return;
      if (q.lock > 0) return;
      if (q.dir < 0 && q.x <= 0.22) {
        q.dir = 1; q.ret++; q.speed *= 1.15; q.cnt.textContent = `${q.ret} / ${q.need}`;
        const p = at(q.ball); burst(p.x, p.y, { r: 44, life: 0.25 }); SFX.block(); floatNum('สะท้อน!', 'heal');
      } else { q.lock = 0.3; SFX.nope(); floatNum('เร็วไป!', 'note'); }
    },
    step(q, dt) {
      q.lock -= dt;
      q.x += q.dir * q.speed * dt;
      if (q.dir > 0 && q.x >= 1) {
        if (q.ret >= q.need) return finishEvent(1);
        q.dir = -1; q.x = 1;
      }
      if (q.dir < 0 && q.x <= -0.03) { eventHurt(0.9); if (S.qte) finishEvent(q.ret / q.need); return; }
      q.ball.style.left = `${Math.max(0, Math.min(1, q.x)) * 100}%`;
    },
    progress: (q) => q.ret / q.need,
  },
  simon: {
    title: 'จำลำดับ!', hint: 'ดูช่องที่สว่าง แล้วกดเลข 1–4 ตามลำดับ',
    open(q, box) {
      q.len = 3 + Math.floor(S.stage / 3); q.flash = 0.5; q.i = 0; q.sub = 'show'; q.showT = 0; q.shown = -1;
      q.seq = []; for (let i = 0; i < q.len; i++) { let n; do { n = 1 + Math.floor(rnd(0, 4)); } while (n === q.seq[i - 1]); q.seq.push(n); }
      q.time = q.len * q.flash + 0.3 + q.len * 0.9 + 1.2;
      const tiles = mk('div', 'tiles');
      for (let i = 1; i <= 4; i++) { const t = mk('div', `tile t${i}`, String(i)); t.dataset.k = `Digit${i}`; tiles.append(t); }
      box.append(tiles); q.tiles = [...tiles.children];
    },
    lit(q, n) { q.tiles.forEach((t, i) => t.classList.toggle('lit', i + 1 === n)); if (n) SFX.note([392, 523, 659, 784][n - 1]); },
    key(q, c) {
      if (q.sub !== 'input') return;
      const m = /^(?:Digit|Numpad)([1-4])$/.exec(c); if (!m) return;
      const n = +m[1];
      this.lit(q, n); later(160, () => q.tiles.forEach((t) => t.classList.remove('lit')));
      if (n === q.seq[q.i]) { q.i++; if (q.i >= q.len) finishEvent(1); }
      else { SFX.nope(); q.tiles[n - 1].classList.add('bad'); finishEvent(q.i / q.len); }
    },
    step(q, dt) {
      if (q.sub !== 'show') return;
      q.showT += dt;
      const k = Math.floor(q.showT / q.flash), inSlot = (q.showT % q.flash) < q.flash * 0.7;
      if (k >= q.len) { q.sub = 'input'; this.lit(q, 0); el.qteHint.textContent = 'ถึงตาเรา! กดเลขตามลำดับ'; return; }
      if (inSlot && k !== q.shown) { q.shown = k; this.lit(q, q.seq[k]); }
      else if (!inSlot) q.tiles.forEach((t) => t.classList.remove('lit'));
    },
    progress: (q) => q.i / q.len,
  },
  wires: {
    title: 'ตัดสายระเบิด!', hint: 'อ่านคำใบ้ แล้วกด 1 2 3 ตัดสายที่ถูก',
    open(q, box) {
      const all = [{ n: 'ชมพู', c: 'var(--acc)' }, { n: 'ม่วง', c: 'var(--pri)' }, { n: 'เหลือง', c: '#ffd84d' }, { n: 'ขาว', c: '#fff' }];
      const cols = all.sort(() => Math.random() - 0.5).slice(0, 3);
      const a = Math.floor(rnd(0, 3)); let clue;
      const r = Math.floor(rnd(0, 4));
      if (r === 0) clue = `ตัดสายสี${cols[a].n}`;
      else if (r === 1) { const o = cols.filter((_, i) => i !== a); clue = `ห้ามตัดสาย${o[0].n} และห้ามตัดสาย${o[1].n}`; }
      else if (r === 2) clue = `ตัดสายที่อยู่${['ซ้ายสุด', 'ตรงกลาง', 'ขวาสุด'][a]}`;
      else clue = a > 0 ? `ตัดสายที่อยู่ขวามือของสาย${cols[a - 1].n}` : `ตัดสายที่อยู่ซ้ายมือของสาย${cols[1].n}`;
      q.answer = a; q.time = Math.max(2.8, 4.4 - S.stage * 0.15);
      box.append(mk('div', 'clue', clue));
      const ws = mk('div', 'wires');
      cols.forEach((c, i) => { const w = mk('div', 'wire'); w.dataset.k = `Digit${i + 1}`; const line = mk('i'); line.style.background = c.c; w.append(line, mk('kbd', '', String(i + 1))); ws.append(w); });
      box.append(ws); q.ws = [...ws.children];
    },
    key(q, c) {
      const m = /^(?:Digit|Numpad)([1-3])$/.exec(c); if (!m) return;
      const i = +m[1] - 1; q.ws[i].classList.add('cut'); SFX.clank();
      if (i === q.answer) finishEvent(1); else { q.ws[q.answer].classList.add('right'); finishEvent(0); }
    },
    progress: () => 0,
  },
  tug: {
    title: 'ชักเย่อ!', hint: 'สลับกด A D ให้เร็ว ดึงเชือกมาฝั่งเรา',
    open(q, box) {
      q.p = 0.5; q.last = ''; q.pull = 0.16 + S.stage * 0.012; q.time = 5;
      const lab = mk('div', 'tuglbl'); lab.append(mk('span', '', 'ฝั่งเรา'), mk('span', '', 'ฝั่งอสูร'));
      q.rope = mk('div', 'rope'); q.rope.append(q.fill = mk('i'), mk('b'));
      const keys = mk('div', 'tugkeys'), l = mk('kbd', 'now', 'A'), r = mk('kbd', 'now', 'D'); l.dataset.k = 'KeyA'; r.dataset.k = 'KeyD'; keys.append(l, r);
      box.append(lab, q.rope, keys); q.keys = [...keys.children];
    },
    key(q, c) {
      c = ARROW_ALIAS[c] || c;
      if (c !== 'KeyA' && c !== 'KeyD') return;
      if (c === q.last) { replay(q.rope, 'no'); return; }
      q.last = c; q.p += 0.05; SFX.tick(Math.round(q.p * 10));
      q.keys.forEach((k) => k.classList.toggle('now', k.dataset.k !== c));
      if (q.p >= 1) finishEvent(1);
    },
    step(q, dt) {
      q.p -= q.pull * dt;
      if (q.p <= 0) return finishEvent(0);
      q.fill.style.width = `${Math.min(1, q.p) * 100}%`;
    },
    progress: (q) => Math.max(0, Math.min(1, q.p)),
  },
};
export function startEvent(type) {
  const E = EVENTS[type];
  releaseSlash(true); endUlt(); closeMini(); SFX.engineStop();
  S.qte = { kind: 'event', type, phase: 'charge', t: 0.7 };
  el.stage.classList.add('qte-on'); el.arena.classList.add('danger');
  showBanner('อีเวนต์!', E.title, 'ult'); pose('ev-call');
  const c = bossPt(); suctionLines(c.x, c.y, 200, 200, { n: 22, len: 60, life: 0.45 });
  SFX.alarm(true);
  log(`${stageDef().name}: ${E.title}`);
}
function openEvent() {
  const q = S.qte, E = EVENTS[q.type];
  q.phase = 'input';
  el.qteName.textContent = E.title; el.qteKeys.innerHTML = ''; el.qteBox.innerHTML = ''; el.qteHint.textContent = E.hint;
  el.qte.dataset.ev = q.type;
  E.open(q, el.qteBox); q.time0 = q.time;
  el.qte.hidden = false;
}
export function stepEvent(real) {
  const q = S.qte;
  if (q.phase === 'charge') { q.t -= real; B.sc.to = 1.08; if (q.t <= 0) openEvent(); return; }
  const E = EVENTS[q.type];
  q.time -= real;
  if (E.step) E.step(q, real);
  if (S.qte !== q) return;
  el.qteBar.querySelector('i').style.width = `calc(${Math.max(0, q.time / q.time0) * 100}% - 6px)`;
  if (q.time <= 0) finishEvent(E.progress(q));
}
export function eventKey(code) { const q = S.qte; if (!q || q.phase !== 'input') return; EVENTS[q.type].key(q, code); }
function finishEvent(progress) {
  const q = S.qte; if (!q || q.kind !== 'event') return;
  const E = EVENTS[q.type], d = stageDef();
  closeQte(); S.clock = 0; S.atkN++;
  if (progress >= 1) {
    const dmg = Math.round(S.maxHp * 0.04), c = bossPt();
    impactRays(c.x, c.y, { innerR: 90, outerR: 260, life: 0.4 }); sfx('zubaan', c.x, c.y - 190, { size: 150, life: 0.8 });
    SFX.block(); SFX.unlock();
    showBanner('ผ่าน!', `${E.title.replace('!', '')} · สวน -${dmg}`, 'win');
    S.blockCoins = (S.blockCoins || 0) + 3;
    if (armed('ult')) S.ult = Math.min(100, S.ult + 10);
    log(`ผ่านอีเวนต์ “${E.title}” +3 เหรียญ`);
    hitBoss(dmg, { heavy: true, src: 'counter', pierce: true }); updateUlt();
    return;
  }
  if (!E.live) {
    const dmg = Math.round(d.dmg * 1.8 * (1 - progress) * (S.phase >= 2 ? 1.2 : 1));
    if (dmg > 0) eventHurtRaw(dmg);
  }
  log(`พลาดอีเวนต์ “${E.title}”`);
}
function eventHurtRaw(dmg) {
  const p = at(el.phpBar, 0.5, 0.5);
  inkBurst(p.x, p.y, { r: 150, spikes: 16, doubleLayer: true, life: 0.4 }); sfx('dogon', p.x, p.y - 90, { size: 150, life: 0.7 });
  SFX.boom(); SFX.hurt(); replay(el.player, 'ouch'); heroAct('hurt'); shake(14);
  S.php = Math.max(0, S.php - dmg); S.combo = 0; S.comboT = 0; S.hitTaken++; loseStars();
  updatePhp();
  if (S.php <= 0) lose();
}
