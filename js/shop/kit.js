import { at, burst, kira, later, sfx } from '../core/util.js';
import { SFX } from '../audio/sfx.js';
import { EQUIPPABLE, MAGIC, PUNCH, SLOTS } from '../data.js';
import { el } from '../dom.js';
import { log, replay, S } from '../state.js';
import { SLASH_CUT, SLASH_FAST_MULT, SLASH_FIN } from '../weapons/sword.js';
import { renderPad } from '../input/touch-pad.js';

// ======================= kit: what you own =======================
const MOVE_INFO = { slash: ['ดาบ', 'กด F แล้วกด W A S D ตามทิศให้ไว'], magic: ['คัมภีร์เวท', 'กดเลขเปิดคัมภีร์ แล้วพิมพ์รหัส 4 หลัก'], dial: ['โอเวอร์ไดรฟ์', 'ค้าง G เร่งรอบ กด W เข้าเกียร์ในโซน'], ult: ['ท่าไม้ตาย', 'เกจเต็มกด R แล้วกด W A S D ตามโน้ต'],
  gun: ['ปืนกล', 'กด Q เปิดเป้า W A S D เล็ง Q ยิง'], bow: ['ธนู', 'กด E ยิงตอนช่องโล่หมุนมาด้านล่าง'], bomb: ['ระเบิด', 'กด B แล้วกด A S D ปาระเบิดที่ตกลงมา'], freeze: ['คทาน้ำแข็ง', 'กด V แล้วค้าง A D รับเกล็ดหิมะ'], combo: ['ไพ่คอมโบ', 'สลับอาวุธเก็บดาว ครบแล้วกด C ทายไพ่ด้วย W S'] };
const shownMoves = new Set();
export function refreshKit(reveal) {
  later(0, renderPad);
  const own = S.own || {}, fresh = [];
  for (const id of Object.keys(MOVE_INFO)) {
    const on = !!own[id] && (S.equip || []).includes(id);
    document.querySelectorAll(`[data-move="${id}"]`).forEach((n) => { n.hidden = !on; if (!on) n.querySelector('.new')?.remove(); });
    // bought in the shop: hold the reveal until the next fight starts
    if (on && !shownMoves.has(id) && (reveal || S.mode !== 'shop')) { shownMoves.add(id); fresh.push(id); }
    if (!on) shownMoves.delete(id);
  }
  const left = EQUIPPABLE.filter((id) => !own[id]).length, free = SLOTS - (S.equip || []).length;
  el.teaser.hidden = left <= 0 || free <= 0;
  el.teaserText.textContent = `ช่องอาวุธว่าง ${free} ช่อง · ยังมีอาวุธให้ซื้ออีก ${left} ชิ้น`;
  const pl = own.punch || 0;
  el.tagPunch.textContent = `${PUNCH[pl]} · ตรงจังหวะ ${Math.round(PUNCH[pl] * 3.5)}${pl ? ` · Lv ${pl + 1}` : ''}`;
  const su = own.slashUp ? 1 : 0; el.tagSlash.textContent = `ทิศละ ${SLASH_CUT[su]} · ปิด ${SLASH_FIN[su]}–${Math.round(SLASH_FIN[su] * SLASH_FAST_MULT)}`;
  el.tagMagic.textContent = `${MAGIC[own.magicUp ? 1 : 0]} · ติดกัน +30%`;
  if (reveal && fresh.length) later(150, () => revealMoves(fresh));
}
function revealMoves(ids) {
  ids.forEach((id, i) => later(i * 200, () => {
    const card = document.querySelector(`.card[data-move="${id}"]`);
    replay(card, 'pop');
    document.querySelector(`.keys span[data-move="${id}"]`)?.classList.add('fresh');
    if (!card.querySelector('.new')) { const t = document.createElement('span'); t.className = 'new'; t.textContent = 'ใหม่!'; card.append(t); }
    later(260, () => {
      const p = at(card);
      burst(p.x, p.y, { r: 90 }); kira(p.x - 90, p.y - 50, { r: 16 }); kira(p.x + 90, p.y - 30, { r: 12 });
      sfx('kiraan', p.x, p.y - 120, { size: 100, life: 0.8 });
      SFX.unlock();
    });
    log(`พร้อมใช้${MOVE_INFO[id][0]}! ${MOVE_INFO[id][1]}`);
  }));
}
