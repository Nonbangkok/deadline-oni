import { $, animeBolt, at, burst, kira, kutsunaBolt, later, mkEl, puff, rnd, sfx, shards, slash, ticks } from '../core/util.js';
import { calmMotion } from '../core/prefs.js';
import { SFX } from '../audio/sfx.js';
import { el } from '../dom.js';
import { bossPt, log, replay, S } from '../state.js';
import { floatNum, hitBoss } from '../combat/hit.js';
import { updatePhp } from '../ui/hud.js';

// ======================= party: friends who fight beside you =======================
export const PARTY_SLOTS = 2;
// each friend levels 1 → 3 in the shop; lv[] holds the numbers for each level
export const PAL_MAX = 3, UP_KEYS = ['Q', 'W', 'E', 'R', 'T'];
export const PALS = [
  { id: 'intern', name: 'น้องมิว', job: 'เด็กฝึกงานไฟแรง', role: 'atk', tag: 'ตีเสริม', price: 80, up: [70, 110],
    lv: [{ cd: 2.6, dmg: 10 }, { cd: 2.2, dmg: 14 }, { cd: 1.8, dmg: 18 }],
    desc: (v) => `ปาก้อนกระดาษใส่อสูรทุก ${v.cd} วิ ก้อนละ ${v.dmg} · ไม่เคยพลาดสักลูก` },
  { id: 'cat', name: 'เจ้านาย', job: 'แมวประจำออฟฟิศ', role: 'trick', tag: 'ตัวป่วน', price: 90, up: [80, 120],
    lv: [{ cd: 3.4, dmg: 14, coin: 3 }, { cd: 3, dmg: 19, coin: 4 }, { cd: 2.6, dmg: 25, coin: 6 }],
    desc: (v) => `ข่วน ${v.dmg} ทุก ${v.cd} วิ · บางทีคาบมา ${v.coin} เหรียญ หรือปากาแฟให้อสูรตีช้าลง 1 วิ` },
  { id: 'nurse', name: 'พี่ฟ้า', job: 'พยาบาลห้องพยาบาล', role: 'heal', tag: 'ฮีล', price: 110, up: [90, 140],
    lv: [{ cd: 5, heal: 6, sos: 35 }, { cd: 4.5, heal: 8, sos: 45 }, { cd: 4, heal: 11, sos: 60 }],
    desc: (v) => `ฟื้นพลังใจ ${v.heal} ทุก ${v.cd} วิ · ต่ำกว่า 25% ฉีดยาฉุกเฉิน +${v.sos} ด่านละครั้ง` },
  { id: 'it', name: 'พี่บิต', job: 'ฝ่ายไอทีสายแฮก', role: 'debuff', tag: 'แฮก', price: 130, up: [110, 160],
    lv: [{ cd: 9, dmg: 24, amp: 1.2, dur: 3 }, { cd: 8, dmg: 32, amp: 1.25, dur: 3.5 }, { cd: 7, dmg: 42, amp: 1.3, dur: 4 }],
    desc: (v) => `แฮกอสูรทุก ${v.cd} วิ ${v.dmg} ดาเมจ · ติดบั๊ก ${v.dur} วิ โดนทุกอย่างแรงขึ้น ${Math.round((v.amp - 1) * 100)}%` },
  { id: 'guard', name: 'ลุงโต', job: 'รปภ. ประจำตึก', role: 'def', tag: 'ป้องกัน', price: 160, up: [130, 190],
    lv: [{ cd: 18, dmg: 20 }, { cd: 15, dmg: 30 }, { cd: 12, dmg: 45 }],
    desc: (v) => `วิ่งมารับท่าอสูรแทนทุก ${v.cd} วิ แล้วสวนกลับ ${v.dmg} · ถ้าเรากางโล่ทันลุงจะรอ` },
];
export const palLv = (id) => Math.min(PAL_MAX, S.pals?.[id] || 0);
export const pv = (id) => PAL[id].lv[Math.max(0, palLv(id) - 1)];
export const PAL = Object.fromEntries(PALS.map((x) => [x.id, x]));
const SKIN = '#ffe6d6', INK = '#1d1a4a';
const legs = (c, w = 9) => `<path d="M42 86V100M58 86V100" stroke-width="${w}"/><path d="M42 86V99M58 86V99" stroke="${c}" stroke-width="${w - 4.5}"/><path d="M36 101.5H47M53 101.5H64" stroke-width="5.5"/>`;
const shadow = (rx = 27) => `<ellipse cx="50" cy="105" rx="${rx}" ry="4" fill="${INK}" fill-opacity=".18" stroke="none"/>`;
const arm = (d, c, w = 8) => `<path d="${d}" stroke-width="${w}"/><path d="${d}" stroke="${c}" stroke-width="${w - 4.5}"/>`;
const PAL_ART = {
  intern: `${shadow()}
    <path d="M30 28Q10 28 11 50Q12 62 4 70Q24 72 29 56Q31 46 35 40Z" fill="#7a4a2a"/><path d="M14 46Q18 54 14 62" stroke="#a86a3e" stroke-width="2"/>
    ${legs('#3b3670')}
    ${arm('M35 68L28 84', '#fff')}<circle cx="27" cy="86" r="4.2" fill="${SKIN}"/>
    <path d="M33 66Q35 58 50 58Q65 58 67 66L68 80H32Z" fill="#fff"/>
    <path d="M31 79H69L72 91Q50 96 28 91Z" fill="#8f8df7"/><path d="M40 80L38 92M50 80V94M60 80L62 92" stroke-width="2"/>
    <path d="M43 59L50 72L57 59" stroke="#ff5fa8" stroke-width="2.6"/>
    <rect x="45" y="71" width="10" height="13" rx="2" fill="#8fe3ff" stroke-width="2.5"/><path d="M47.5 76H52.5M47.5 79.5H51" stroke-width="1.8"/>
    ${arm('M65 66L78 54', '#fff')}<circle cx="80" cy="52" r="4.2" fill="${SKIN}"/>
    <path d="M77 40L84 35L92 39L93 47L87 51L79 48Z" fill="#fff"/><path d="M84 35L85 43L93 47M85 43L79 48" stroke-width="1.6"/>
    <path d="M94 32L98 28M96 38L101 37" stroke="#ff5fa8" stroke-width="2.4"/>
    <circle cx="50" cy="35" r="22" fill="${SKIN}"/>
    <path d="M27 41Q21 11 50 10Q79 11 73 39L70 27Q62 30 57 21Q50 30 38 27Q33 31 31 43Z" fill="#7a4a2a"/>
    <path d="M40 15Q50 11 62 15" stroke="#a86a3e" stroke-width="2.4"/>
    <circle cx="29" cy="29" r="4" fill="#ff5fa8"/>
    <circle cx="42.5" cy="39" r="6.8" fill="#fff" fill-opacity=".6" stroke-width="2.5"/><circle cx="60" cy="39" r="6.8" fill="#fff" fill-opacity=".6" stroke-width="2.5"/><path d="M49.3 39H53.2" stroke-width="2.5"/>
    <circle cx="44" cy="40" r="2.5" fill="${INK}" stroke="none"/><circle cx="61.5" cy="40" r="2.5" fill="${INK}" stroke="none"/><circle cx="45" cy="38.8" r=".9" fill="#fff" stroke="none"/><circle cx="62.5" cy="38.8" r=".9" fill="#fff" stroke="none"/>
    <path d="M46 49Q52 56 58 49Z" fill="#ff5fa8" stroke-width="2.2"/>
    <ellipse cx="35" cy="47" rx="3.2" ry="1.7" fill="#ff8fb8" stroke="none"/><ellipse cx="67" cy="47" rx="3.2" ry="1.7" fill="#ff8fb8" stroke="none"/>`,
  cat: `${shadow(29)}
    <path d="M70 97Q95 94 91 72Q89 61 80 63Q87 71 83 81Q79 88 67 88Z" fill="#ffb347"/><path d="M84 66L88 70M86 76L91 76" stroke="#d9822b" stroke-width="2.4"/>
    <path d="M27 101Q21 72 36 61H64Q79 72 73 101Z" fill="#ffb347"/>
    <path d="M40 101Q38 80 50 75Q62 80 60 101Z" fill="#fff4e0" stroke="none"/>
    <path d="M28 80L34 82M27 88L33 89M72 80L66 82M73 88L67 89" stroke="#d9822b" stroke-width="2.4"/>
    <ellipse cx="39" cy="101" rx="7.5" ry="4.5" fill="#fff4e0"/><ellipse cx="61" cy="101" rx="7.5" ry="4.5" fill="#fff4e0"/>
    <path d="M46 63H54L52 68L56 85L50 91L44 85L48 68Z" fill="#e8483f"/><path d="M47 75L53 79" stroke="#fff" stroke-width="1.8"/>
    <path d="M23 41L25 11L42 24Z" fill="#ffb347"/><path d="M77 41L75 11L58 24Z" fill="#ffb347"/>
    <path d="M28 33L28.5 19L37 26Z" fill="#ff8fb8" stroke="none"/><path d="M72 33L71.5 19L63 26Z" fill="#ff8fb8" stroke="none"/>
    <ellipse cx="50" cy="44" rx="28" ry="23" fill="#ffb347"/>
    <path d="M44 22L46 30M50 21V30M56 22L54 30" stroke="#d9822b" stroke-width="3"/>
    <ellipse cx="50" cy="53" rx="12" ry="8" fill="#fff4e0" stroke="none"/>
    <path d="M32 40Q39 36 46 41M54 41Q61 36 68 40" stroke-width="3"/>
    <path d="M34 43Q39 48 45 43Z" fill="${INK}" stroke-width="2"/><path d="M55 43Q61 48 66 43Z" fill="${INK}" stroke-width="2"/>
    <circle cx="40" cy="44" r=".9" fill="#fff" stroke="none"/><circle cx="61" cy="44" r=".9" fill="#fff" stroke="none"/>
    <path d="M47 50H53L50 53Z" fill="#ff5fa8" stroke-width="2"/><path d="M50 53Q47 58 43 55M50 53Q53 58 57 54" stroke-width="2.2"/>
    <path d="M30 50L16 47M30 54L16 57M70 50L84 47M70 54L84 57" stroke-width="2"/>`,
  nurse: `${shadow()}
    <circle cx="28" cy="20" r="9.5" fill="#8fe3ff"/><circle cx="72" cy="20" r="9.5" fill="#8fe3ff"/><path d="M24 15Q28 12 32 15M68 15Q72 12 76 15" stroke="#fff" stroke-width="2"/>
    ${legs('#fff')}
    ${arm('M35 67L29 83', '#fff')}<circle cx="28" cy="85" r="4.2" fill="${SKIN}"/>
    <path d="M34 64Q36 57 50 57Q64 57 66 64L72 92Q50 97 28 92Z" fill="#fff"/>
    <path d="M31 86Q50 91 69 86" stroke="#ff8fb8" stroke-width="3"/>
    <path d="M50 66V76M45 71H55" stroke="#ff5fa8" stroke-width="4"/>
    <g transform="rotate(32 80 62)"><path d="M80 30V22M74 22H86" stroke-width="3"/><rect x="74" y="30" width="12" height="32" rx="3" fill="#fff"/><rect x="76.5" y="44" width="7" height="16" rx="1" fill="#7dffb0" stroke="none"/><path d="M74 38H78M74 45H78M74 52H78" stroke-width="1.8"/><path d="M80 62V75" stroke-width="2.2"/><circle cx="80" cy="79" r="1.8" fill="#7dffb0" stroke="none"/></g>
    ${arm('M64 67L72 74', '#fff')}<circle cx="74" cy="75" r="4.2" fill="${SKIN}"/>
    <circle cx="50" cy="36" r="22" fill="${SKIN}"/>
    <path d="M29 37Q26 52 31 62Q34 50 34 42Z" fill="#8fe3ff"/><path d="M71 37Q74 52 69 62Q66 50 66 42Z" fill="#8fe3ff"/>
    <path d="M28 42Q23 13 50 12Q77 13 72 42Q70 30 62 25Q55 32 45 27Q37 31 31 42Z" fill="#8fe3ff"/>
    <path d="M38 18L40 8H60L62 18Q50 15 38 18Z" fill="#fff"/><path d="M50 9.6V15.4M47 12.5H53" stroke="#ff5fa8" stroke-width="2.4"/>
    <ellipse cx="43" cy="41" rx="2.9" ry="3.9" fill="${INK}" stroke="none"/><ellipse cx="58" cy="41" rx="2.9" ry="3.9" fill="${INK}" stroke="none"/>
    <circle cx="44" cy="39.5" r="1.1" fill="#fff" stroke="none"/><circle cx="59" cy="39.5" r="1.1" fill="#fff" stroke="none"/>
    <path d="M38.5 37L40.5 38.2M62.5 37L60.5 38.2" stroke-width="2"/>
    <path d="M46 48Q50.5 53 55 48" stroke-width="2.2"/>
    <ellipse cx="36" cy="47" rx="3.2" ry="1.7" fill="#ff8fb8" stroke="none"/><ellipse cx="65" cy="47" rx="3.2" ry="1.7" fill="#ff8fb8" stroke="none"/>`,
  it: `${shadow()}
    ${legs('#3b3670')}
    <path d="M30 68Q32 58 50 58Q68 58 70 68L71 91Q50 96 29 91Z" fill="#2f9e8f"/>
    <path d="M36 60Q50 69 64 60" stroke-width="2.6"/><path d="M45 63V70M55 63V70" stroke="#fff" stroke-width="2"/>
    <path d="M33 60L35 74L28 78L24 70Z" fill="#2f9e8f"/>
    <rect x="33" y="62" width="34" height="21" rx="2.5" fill="#6a668f"/>
    <path d="M45 67L41.5 72.5L45 78M55 67L58.5 72.5L55 78M51.5 66L48.5 79" stroke="#7dffb0" stroke-width="2.2"/>
    <path d="M28 83H72L76 89H24Z" fill="#b8b3ff"/>
    <circle cx="30" cy="81" r="4.2" fill="${SKIN}"/><circle cx="70" cy="81" r="4.2" fill="${SKIN}"/>
    <circle cx="50" cy="35" r="22" fill="${SKIN}"/>
    <path d="M27 38Q19 21 31 14L29 5L39 10L43 2L50 9L58 3L60 11L70 8L68 16Q81 24 73 38L68 28L61 31L55 23L48 30L40 25L33 32Z" fill="${INK}"/>
    <path d="M26 35Q25 8 50 7Q75 8 74 35" stroke="#ff5fa8" stroke-width="4.5"/>
    <rect x="20" y="30" width="10" height="15" rx="4.5" fill="#ff5fa8"/><rect x="70" y="30" width="10" height="15" rx="4.5" fill="#ff5fa8"/>
    <rect x="36" y="35" width="12" height="9" rx="2" fill="#7dffb0" fill-opacity=".45" stroke-width="2.5"/><rect x="53" y="35" width="12" height="9" rx="2" fill="#7dffb0" fill-opacity=".45" stroke-width="2.5"/><path d="M48 38.5H53" stroke-width="2.5"/>
    <circle cx="43" cy="40" r="2" fill="${INK}" stroke="none"/><circle cx="60" cy="40" r="2" fill="${INK}" stroke="none"/>
    <path d="M45 50Q52 52 57 46" stroke-width="2.4"/><path d="M38 33L46 34.5M55 34.5L63 33" stroke-width="2.6"/>`,
  guard: `${shadow(32)}
    <path d="M40 88V100M60 88V100" stroke-width="12"/><path d="M40 88V99M60 88V99" stroke="#2b3a7a" stroke-width="7"/><path d="M32 101.5H47M53 101.5H68" stroke-width="6.5"/>
    ${arm('M26 69L18 85', '#33479a', 11)}<circle cx="17" cy="87" r="5" fill="#f2c9a0"/>
    <path d="M22 71Q26 56 50 56Q74 56 78 71L76 92Q50 98 24 92Z" fill="#33479a"/>
    <path d="M39 58L50 70L61 58" stroke-width="2.4"/><path d="M50 70V84" stroke-width="2"/>
    <path d="M25 84Q50 90 75 84" stroke-width="4"/><rect x="46" y="83.5" width="8" height="6" rx="1" fill="#ffd84d" stroke-width="2"/>
    <path d="M38 64L40 68L44 68.4L41 71L42 75L38 73L34 75L35 71L32 68.4L36 68Z" fill="#ffd84d" stroke-width="1.8"/>
    <path d="M64 56H92Q94 79 78 97Q62 79 64 56Z" fill="#8fe3ff" fill-opacity=".9"/>
    <path d="M69 61L69 77" stroke="#fff" stroke-width="3"/><path d="M72 66H86M74 72H84" stroke-width="2.4"/>
    <circle cx="29" cy="38" r="4.5" fill="#f2c9a0"/><circle cx="71" cy="38" r="4.5" fill="#f2c9a0"/>
    <circle cx="50" cy="35" r="21.5" fill="#f2c9a0"/>
    <path d="M28 30Q28 9 50 9Q72 9 72 30Z" fill="#33479a"/><path d="M25 30H76Q79 35 70 35H29Q22 35 25 30Z" fill="${INK}"/>
    <circle cx="50" cy="19.5" r="5" fill="#ffd84d" stroke-width="2"/>
    <path d="M36 37.5L46 40M64 37.5L54 40" stroke-width="3.6"/>
    <circle cx="42" cy="43" r="2.4" fill="${INK}" stroke="none"/><circle cx="58" cy="43" r="2.4" fill="${INK}" stroke="none"/>
    <path d="M37 51Q43 45 50 49Q57 45 63 51Q57 54 50 51.5Q43 54 37 51Z" fill="${INK}"/>
    <path d="M44 56Q50 58 56 56" stroke-width="2.2"/>`,
};
export const palSvg = (id, cls = '', crop) => `<svg class="${cls}" viewBox="${crop ? '18 4 64 64' : '0 0 100 110'}" aria-hidden="true" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${PAL_ART[id]}</svg>`;
const PAPER_SVG = `<svg viewBox="0 0 30 30" fill="#fff" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"><path d="M6 12L11 4L20 6L26 13L23 23L13 26L5 21Z"/><path d="M11 4L14 14L26 13M14 14L13 26M14 14L5 21" fill="none" stroke-width="1.6"/></svg>`;
const COFFEE_SVG = `<svg viewBox="0 0 30 30" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"><path d="M7 9H23L21 26H9Z" fill="#fff"/><path d="M8 15H22L21 21H9Z" fill="#a0622d" stroke="none"/><path d="M6 9H24" stroke-width="3"/><path d="M12 6Q13 3 12 1M18 6Q19 3 18 1" fill="none" stroke="#b8b3ff" stroke-width="2"/></svg>`;
const CLAW_SVG = `<svg viewBox="0 0 30 30" fill="none" stroke="#ff5fa8" stroke-width="3.4" stroke-linecap="round"><path d="M6 6Q14 14 10 26M14 4Q22 12 18 26M22 4Q28 12 26 22"/></svg>`;

export function renderParty() {
  const box = $('#party'); if (!box) return;
  box.innerHTML = '';
  (S.party || []).forEach((id, i) => {
    const n = mkEl('div', 'pal'); n.dataset.id = id; n.dataset.slot = i; n.title = `${PAL[id].name} Lv ${palLv(id)} · ${PAL[id].tag}`;
    n.innerHTML = palSvg(id, 'palart') + `<span class="pcd"><i></i></span><b class="plv" data-l="${palLv(id)}">Lv${palLv(id)}</b>`;
    box.append(n);
  });
}
const palEl = (id) => document.querySelector(`#party .pal[data-id="${id}"]`);
function palSay(id, text, cls = '') { const n = palEl(id); if (!n) return; const t = mkEl('span', `palsay ${cls}`, text); n.append(t); later(950, () => t.remove()); }
function palHop(id, cls = 'act') { const n = palEl(id); if (n) replay(n, cls); }
const palAim = () => { const c = bossPt(); return { x: c.x + rnd(-70, 70), y: c.y + rnd(-80, 30) }; };
// a thrown thing, page space, a short arc
function toss(from, to, html, ms, onHit, arc = 70) {
  const n = mkEl('i', 'toss'); n.innerHTML = html; document.body.append(n);
  n.style.left = `${from.x}px`; n.style.top = `${from.y}px`;
  const dx = to.x - from.x, dy = to.y - from.y;
  const a = n.animate([
    { transform: 'translate(-50%,-50%) rotate(0deg)' },
    { transform: `translate(-50%,-50%) translate(${dx * 0.5}px,${dy * 0.5 - arc}px) rotate(300deg)`, offset: 0.5 },
    { transform: `translate(-50%,-50%) translate(${dx}px,${dy}px) rotate(600deg)` }], { duration: calmMotion ? 1 : ms, easing: 'linear' });
  a.onfinish = () => { n.remove(); if (S.mode === 'fight') onHit(to); };
}
function palHeal(n, sos) {
  const before = S.php; S.php = Math.min(S.maxPhp, S.php + n); updatePhp();
  const q = at($('#hero'), 0.5, 0.4); kira(q.x, q.y - 20, { r: sos ? 18 : 10 });
  if (sos) { burst(q.x, q.y, { r: 70 }); sfx('kira', q.x + 40, q.y - 70, { size: 90, life: 0.6 }); }
  palHop('nurse'); palSay('nurse', `+${S.php - before}`, 'heal'); SFX.unlock();
}
const PAL_ACT = {
  intern(n) {
    palHop('intern'); SFX.tick(6);
    toss(at(n, 0.75, 0.3), palAim(), PAPER_SVG, 420, (c) => { burst(c.x, c.y, { r: 30, life: 0.2 }); hitBoss(pv('intern').dmg, { src: 'pal' }); });
  },
  cat(n) {
    const r = Math.random(); palHop('cat');
    if (r < 0.18 && !S.warned && S.clock > 1) {
      palSay('cat', 'เมี้ยว~');
      toss(at(n, 0.6, 0.4), palAim(), COFFEE_SVG, 460, (c) => { puff(c.x, c.y, { n: 6, size: 18 }); S.clock = Math.max(0, S.clock - 1); floatNum('กาแฟหก! อสูรช้าลง', 'note'); });
      return;
    }
    if (r < 0.4) {
      const coin = pv('cat').coin; S.coins += coin; el.coins.textContent = S.coins; replay(el.wallet, 'bump');
      const q = at(n, 0.5, 0.3); kira(q.x, q.y, { r: 10 }); SFX.coin(); palSay('cat', `+${coin} เหรียญ`, 'gold');
      return;
    }
    palSay('cat', 'แฮ่!', 'hot');
    toss(at(n, 0.6, 0.4), palAim(), CLAW_SVG, 300, (c) => {
      for (let i = 0; i < 3; i++) slash(c.x - 22 + i * 22, c.y, { len: 110, ang: 1.2, thick: 7, life: 0.22 });
      SFX.slash(0.3); hitBoss(pv('cat').dmg, { src: 'pal' });
    }, 40);
  },
  nurse() { if (S.php >= S.maxPhp) return false; palHeal(pv('nurse').heal); },
  it(n) {
    palHop('it'); palSay('it', 'แฮก!', 'blue');
    toss(at(n, 0.7, 0.45), palAim(), '<b class="bits">&lt;/&gt;</b>', 480, (c) => {
      ticks(c.x, c.y, { n: 6, r: 20, len: 14, life: 0.3 }); SFX.tick(3);
      const v = pv('it'); S.bugT = v.dur; S.bugAmp = v.amp; el.boss.classList.add('bugged'); hitBoss(v.dmg, { src: 'pal' }); floatNum(`ติดบั๊ก! แรงขึ้น ${Math.round((v.amp - 1) * 100)}%`, 'note');
    }, 30);
  },
};
export function stepParty(real) {
  if (S.bugT > 0) { S.bugT -= real; if (S.bugT <= 0) el.boss.classList.remove('bugged'); }
  if (!S.party?.length) return;
  const sts = S.palSt || (S.palSt = {});
  for (const id of S.party) {
    const p = pv(id), st = sts[id] || (sts[id] = { t: rnd(0, p.cd * 0.5), cd: 0 }), n = palEl(id);
    if (!n) continue;
    let f;
    if (id === 'guard') { if (st.cd > 0) st.cd = Math.max(0, st.cd - real); f = 1 - st.cd / p.cd; }
    else {
      if (id === 'nurse' && !S.nurseSOS && S.php > 0 && S.php <= S.maxPhp * 0.25) { S.nurseSOS = true; palHeal(p.sos, true); log(`พี่ฟ้าฉีดยาฉุกเฉิน! พลังใจ +${p.sos}`); }
      if (!S.qte) st.t = Math.min(p.cd, st.t + real);
      if (st.t >= p.cd && !S.qte && PAL_ACT[id](n) !== false) st.t = 0;
      f = st.t / p.cd;
    }
    const bar = n.querySelector('.pcd'); bar.firstChild.style.width = `${f * 100}%`; bar.classList.toggle('ready', f >= 1);
  }
}
// the guard steps in front of a blow you did not shield
export function guardTake(idx, b) {
  if (!S.party?.includes('guard')) return false;
  const st = (S.palSt || {}).guard, n = palEl('guard'); if (!st || !n) return false;
  if (!(S.stageT < S.guardWin)) {
    if (idx !== 0 || st.cd > 0) return false;
    st.cd = pv('guard').cd; S.guardWin = S.stageT + 1.1;
    n.classList.add('guarding'); later(1000, () => n.classList.remove('guarding'));
    palSay('guard', 'ไม่ผ่าน!', 'hot'); log('ลุงโตวิ่งมารับท่าแทน!');
    later(260, () => { const g = at(n, 0.5, 0.4), c = bossPt(); animeBolt(g.x, g.y, c.x, c.y, { width: 10, color: 'pink', life: 0.25 }); hitBoss(pv('guard').dmg, { src: 'pal' }); });
  }
  const g = at(n, 0.6, 0.45);
  kutsunaBolt(b.x, b.y + 50, g.x, g.y, { width: 12, life: 0.3 });
  burst(g.x, g.y, { r: 60 }); shards(g.x, g.y, { n: 7, speed: 220 });
  sfx('gachan', g.x, g.y - 80, { size: 100, life: 0.6 }); SFX.block();
  return true;
}
