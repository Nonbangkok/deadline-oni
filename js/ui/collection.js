import { later, mkEl } from '../core/util.js';
import { SFX } from '../audio/sfx.js';
import { ARROWS, MOVES, P2_MOVE, STAGES } from '../data.js';
import { el } from '../dom.js';
import { fmtTime, log, S } from '../state.js';
import { bossArt, heroClone } from '../hero/hero.js';

// ======================= collection =======================
const META_KEY = 'deadline-oni-meta1';
export const META = (() => {
  let m = null; try { m = JSON.parse(localStorage.getItem(META_KEY) || 'null'); } catch {}
  return Object.assign({ gems: 0, kills: {}, best: {}, ach: {}, lost: {}, skins: ['hoodie'], skin: 'hoodie', title: '' }, m || {});
})();
export function saveMeta() { try { localStorage.setItem(META_KEY, JSON.stringify(META)); } catch {} }
const BEAST = STAGES.map((d, i) => (d.bonus ? -1 : i)).filter((i) => i >= 0);
const SKINS = [
  { id: 'hoodie', name: 'ฮู้ดม่วงพื้นฐาน', price: 0, d: 'ชุดประจำตัว · อาวุธสีชมพู' },
  { id: 'suit', name: 'สูทมนุษย์เงินเดือน', price: 3, d: 'เนกไทแดง · อาวุธสีฟ้าน้ำแข็ง' },
  { id: 'ninja', name: 'นินจาเที่ยงคืน', price: 4, d: 'ผ้าปิดหน้า · อาวุธสีม่วงเงา' },
  { id: 'idol', name: 'ไอดอลป๊อป', price: 4, d: 'กิ๊บดาว · อาวุธสีชมพูหวาน' },
  { id: 'samurai', name: 'ซามูไรเดดไลน์', price: 5, d: 'จุกผม เกราะไหล่ · อาวุธสีทอง' },
  { id: 'gold', name: 'ทองคำโบนัสปลายปี', price: 8, d: 'มงกุฎทอง · ทั้งตัวเรืองแสง' },
];
const ACH = [
  { id: 'first', name: 'ก้าวแรก', d: 'ล้มบอสตัวแรก', gems: 1, title: 'พนักงานฝึกหัด' },
  { id: 'nohit', name: 'ไร้รอยขีดข่วน', d: 'ชนะบอสโดยไม่โดนตีเลย', gems: 2, title: 'ผู้ไม่เคยโดนตี' },
  { id: 'perfect5', name: 'การ์ดเหล็ก', d: 'กันเป๊ะ 5 ครั้งในด่านเดียว', gems: 2, title: 'กำแพงมนุษย์' },
  { id: 'combo30', name: 'มือระวิง', d: 'คอมโบ 30 ฮิต', gems: 2, title: 'นักรัวคีย์' },
  { id: 'finisher', name: 'ปิดจ็อบ', d: 'ปิดฉากบอสด้วยท่าไม้ตาย', gems: 3, title: 'ผู้ปิดจ็อบ' },
  { id: 'counter', name: 'สวนกลับ', d: 'ตอบโต้ท่าไม้ตายของบอสได้', gems: 2, title: 'นักสวนหมัด' },
  { id: 'speed', name: 'ส่งงานก่อนเวลา', d: 'ล้มบอสได้ภายใน 25 วินาที', gems: 2, title: 'สายสปีด' },
  { id: 'arsenal', name: 'คลังแสง', d: 'มีอาวุธครบ 9 ชิ้นในเกมเดียว', gems: 3, title: 'นักสะสมอาวุธ' },
  { id: 'rich', name: 'โบนัสก้อนโต', d: 'มีเหรียญ 600 ขึ้นไป', gems: 1, title: 'เศรษฐีออฟฟิศ' },
  { id: 'comeback', name: 'ล้มแล้วลุก', d: 'ชนะด่านที่เคยแพ้', gems: 1, title: 'ไม่ยอมแพ้' },
  { id: 'bestiary', name: 'สมุดอสูรครบเล่ม', d: `ล้มบอสครบทั้ง ${BEAST.length} ตัว`, gems: 3, title: 'นักล่าอสูร' },
  { id: 'clear', name: 'ปิดโปรเจกต์', d: `ชนะครบ ${STAGES.length} ด่าน`, gems: 5, title: 'จ้าวแห่งเดดไลน์' },
];
export function applyLook() {
  el.hero.dataset.skin = META.skin;
  el.heroTitle.textContent = META.title ? `“${META.title}”` : 'ยังไม่มีฉายา';
}
function toast(top, big, small) {
  const n = mkEl('div', 'toast'), t = mkEl('span');
  t.append(mkEl('small', '', top), mkEl('b', '', big), mkEl('em', '', small));
  n.append(mkEl('span', 'medal'), t);
  el.toasts.append(n); SFX.unlock?.();
  later(3600, () => { n.classList.add('out'); later(380, () => n.remove()); });
}
export function unlock(id) {
  if (META.ach[id]) return;
  const a = ACH.find((x) => x.id === id); if (!a) return;
  META.ach[id] = 1; META.gems += a.gems; saveMeta();
  toast('ปลดล็อกความสำเร็จ!', a.name, `+${a.gems} เพชร · ได้ฉายา “${a.title}”`);
  log(`ความสำเร็จ “${a.name}” +${a.gems} เพชร`);
}
export function recordWin(d) {
  const i = S.stage;
  if (!d.bonus) {
    const first = !META.kills[i];
    META.kills[i] = (META.kills[i] || 0) + 1;
    if (!META.best[i] || S.stageT < META.best[i]) META.best[i] = Math.round(S.stageT * 10) / 10;
    if (first) { META.gems += 1; toast('บันทึกลงสมุดอสูร', d.name, '+1 เพชร · ล้มได้ครั้งแรก'); }
    unlock('first');
    if (S.hitTaken === 0) unlock('nohit');
    if (S.stageT < 25) unlock('speed');
    if (META.lost[i]) unlock('comeback');
    if (BEAST.every((j) => META.kills[j])) unlock('bestiary');
  }
  if (S.perfects >= 5) unlock('perfect5');
  if (S.finished) unlock('finisher');
  if (S.coins >= 600) unlock('rich');
  if (i === STAGES.length - 1) unlock('clear');
  saveMeta();
}

export const C = { open: false, tab: 0, sel: [0, 0, 0] };
const COLL_COLS = () => (innerWidth <= 760 ? [3, 2, 2] : [6, 3, 3]);
const collCount = (t) => [BEAST.length, ACH.length, SKINS.length][t];
export function openColl(tab) { if (tab != null) C.tab = tab; C.open = true; el.coll.hidden = false; renderColl(); }
function closeColl() { C.open = false; el.coll.hidden = true; }
function renderColl() {
  el.gems.textContent = META.gems;
  el.collTabs.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === C.tab));
  const body = el.collBody; body.replaceChildren();
  if (C.tab === 0) renderBeasts(body); else if (C.tab === 1) renderAchs(body); else renderSkins(body);
}
function li(label, text) { const n = mkEl('li'); n.append(mkEl('b', '', label), text); return n; }
function renderBeasts(body) {
  const grid = mkEl('div', 'cgrid beasts');
  BEAST.forEach((si, k) => {
    const d = STAGES[si], n = META.kills[si] || 0;
    const c = mkEl('button', 'ccard' + (k === C.sel[0] ? ' sel' : '') + (n ? '' : ' locked')); c.type = 'button'; c.dataset.k = k;
    c.append(bossArt(d.look, d.body), mkEl('b', '', n ? d.name : '???'), mkEl('small', '', n ? `ล้มแล้ว ${n} ครั้ง` : `ด่าน ${si + 1}`));
    grid.append(c);
  });
  const si = BEAST[C.sel[0]], d = STAGES[si], n = META.kills[si] || 0;
  const info = mkEl('div', 'cinfo' + (n ? '' : ' locked')), txt = mkEl('div');
  info.append(bossArt(d.look, d.body, n ? 'p2' : ''), txt);
  if (n) {
    const p2 = P2_MOVE[d.look], ul = mkEl('ul');
    ul.append(li('ท่าโจมตี', d.moves.map((m) => MOVES[m]).join(' · ')),
      li('ร่างคลั่ง', `โจมตีถี่ขึ้น ได้ท่า “${MOVES[p2]}”${d.rage2 ? ` · ร่างสุดท้ายได้ “${MOVES[p2 === 'nova' ? 'rush' : 'nova']}”` : ''}`),
      li('ท่าไม้ตาย', d.ult ? `“${d.ult.name}”` : '-'),
      li('สถิติ', `ล้มแล้ว ${n} ครั้ง · เร็วสุด ${fmtTime(META.best[si] || 0)}`));
    txt.append(mkEl('h3', '', d.name), mkEl('p', 'dim', `ด่าน ${si + 1} · ${d.trait}`), ul);
  } else txt.append(mkEl('h3', '', '???'), mkEl('p', 'dim', `ยังไม่เคยล้ม · เจอได้ที่ด่าน ${si + 1}`));
  body.append(grid, info);
}
function renderAchs(body) {
  const got = ACH.filter((a) => META.ach[a.id]).length;
  body.append(mkEl('p', 'ctop', `ปลดล็อกแล้ว ${got}/${ACH.length} · กด Enter ที่ความสำเร็จที่ได้แล้วเพื่อใช้ฉายานั้น`));
  const grid = mkEl('div', 'cgrid achs');
  ACH.forEach((a, k) => {
    const has_ = !!META.ach[a.id];
    const c = mkEl('button', 'ccard' + (k === C.sel[1] ? ' sel' : '') + (has_ ? ' got' : '')); c.type = 'button'; c.dataset.k = k;
    const t = mkEl('span', 't'); t.append(mkEl('b', '', a.name), mkEl('small', '', a.d), mkEl('em', '', `+${a.gems} เพชร · ฉายา “${a.title}”`));
    c.append(mkEl('span', 'medal'), t);
    if (has_ && META.title === a.title) c.append(mkEl('span', 'badge', 'ใช้อยู่'));
    grid.append(c);
  });
  body.append(grid);
}
function renderSkins(body) {
  body.append(mkEl('p', 'ctop', `ซื้อชุดด้วยเพชร · ได้เพชรจากการล้มบอสครั้งแรกและปลดล็อกความสำเร็จ · ฉายาตอนนี้: ${META.title ? `“${META.title}”` : 'ยังไม่มี'}`));
  const grid = mkEl('div', 'cgrid skins');
  SKINS.forEach((sk, k) => {
    const own = META.skins.includes(sk.id), on = META.skin === sk.id;
    const c = mkEl('button', 'ccard' + (k === C.sel[2] ? ' sel' : '') + (own ? ' own' : '')); c.type = 'button'; c.dataset.k = k;
    const price = mkEl('span', 'price');
    if (own) price.textContent = on ? 'ใส่อยู่' : 'มีแล้ว · Enter เพื่อใส่';
    else price.append(mkEl('span', 'gem'), ` ${sk.price} เพชร`);
    c.append(heroClone('', sk.id), mkEl('b', '', sk.name), mkEl('small', '', sk.d), price);
    if (on) c.append(mkEl('span', 'badge', 'ใส่อยู่'));
    grid.append(c);
  });
  body.append(grid);
}
function collAct() {
  const k = C.sel[C.tab];
  if (C.tab === 1) {
    const a = ACH[k];
    if (!META.ach[a.id]) { collNo(k); return; }
    META.title = META.title === a.title ? '' : a.title; SFX.coin();
  } else if (C.tab === 2) {
    const sk = SKINS[k];
    if (!META.skins.includes(sk.id)) {
      if (META.gems < sk.price) { collNo(k); return; }
      META.gems -= sk.price; META.skins.push(sk.id); SFX.unlock?.();
      toast('ได้ชุดใหม่!', sk.name, `ใช้ไป ${sk.price} เพชร`);
    } else SFX.coin();
    META.skin = sk.id;
  } else return;
  saveMeta(); applyLook(); renderColl();
}
function collNo(k) { SFX.nope(); const c = el.collBody.querySelector(`.ccard[data-k="${k}"]`); c?.classList.remove('no'); void c?.offsetWidth; c?.classList.add('no'); }
export function collKey(k, e) {
  if (e.repeat && !ARROWS[k]) return;
  if (k === 'Escape' || k === 'KeyK') closeColl();
  else if (/^(Digit|Numpad)[123]$/.test(k)) { C.tab = +k.slice(-1) - 1; renderColl(); }
  else if (k === 'Tab') { C.tab = (C.tab + (e.shiftKey ? 2 : 1)) % 3; renderColl(); }
  else if (ARROWS[k]) {
    const cols = COLL_COLS()[C.tab], n = collCount(C.tab), d = { KeyA: -1, KeyD: 1, KeyW: -cols, KeyS: cols }[k];
    const v = C.sel[C.tab] + d;
    if (v >= 0 && v < n) { C.sel[C.tab] = v; renderColl(); }
  } else if (k === 'Enter' || k === 'Space') collAct();
}
el.collTabs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { C.tab = +b.dataset.t; renderColl(); } });
el.collBody.addEventListener('click', (e) => {
  const c = e.target.closest('.ccard'); if (!c) return;
  const k = +c.dataset.k;
  if (C.sel[C.tab] !== k) { C.sel[C.tab] = k; renderColl(); }
  else collAct();
});
el.coll.addEventListener('click', (e) => { if (e.target === el.coll) closeColl(); });
document.querySelector('.keys [data-k="K"]').addEventListener('click', () => { if (['idle', 'over', 'shop'].includes(S.mode)) openColl(); });
