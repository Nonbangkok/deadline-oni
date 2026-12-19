import { at, burst, kira, later, sfx } from '../core/util.js';
import { SFX } from '../audio/sfx.js';
import { ITEMS, KEYS, SLOTS } from '../data.js';
import { el } from '../dom.js';
import { has, lvl, replay, S, stageDef } from '../state.js';
import { startStage } from '../game/stages.js';
import { icon } from '../art/items.js';
import { refreshKit } from './kit.js';
import { setShopTab } from '../party/party-page.js';
import { unlock } from '../ui/collection.js';
import { updatePhp } from '../ui/hud.js';

// ======================= shop =======================
function priceOf(it) { return it.price(lvl(it.id)); }
function maxOf(it) { return it.max || 1; }
const itemEl = (i) => el.items.querySelector(`.item[data-i="${i}"]`);
function paintSlots(warn) {
  const n = S.equip.length;
  el.slotInfo.innerHTML = '';
  const b = document.createElement('b'); b.textContent = `ติดตั้ง ${n}/${SLOTS}`;
  el.slotInfo.append(b, warn ? ' · ช่องเต็ม! กดอาวุธที่ติดตั้งอยู่เพื่อถอดก่อน' : ' · ซื้อแล้วติดตั้งให้อัตโนมัติ · กดอาวุธที่มีเพื่อสลับ');
  el.slotBar.innerHTML = Array.from({ length: SLOTS }, (_, k) => S.equip[k] ? `<i title="${ITEMS.find((x) => x.id === S.equip[k]).name}">${icon(S.equip[k])}</i>` : '<i class="empty"></i>').join('');
  el.slotInfo.classList.remove('full'); if (warn) { void el.slotInfo.offsetWidth; el.slotInfo.classList.add('full'); }
}
function toggleEquip(it, i) {
  const card = itemEl(i), on = S.equip.includes(it.id);
  if (!on && S.equip.length >= SLOTS) { SFX.nope(); replay(card, 'no'); paintSlots(true); return; }
  S.equip = on ? S.equip.filter((x) => x !== it.id) : [...S.equip, it.id];
  SFX.clank(); renderShop(); refreshKit();
  const st = document.createElement('span'); st.className = 'stamp'; st.textContent = on ? 'ถอดแล้ว' : 'ติดตั้ง!';
  itemEl(i)?.append(st);
}
export function renderShop() {
  el.shopCoins.textContent = S.coins; paintSlots();
  el.wGrid.innerHTML = ''; el.gGrid.innerHTML = '';
  ITEMS.forEach((it, i) => {
    const l = lvl(it.id), maxed = l >= maxOf(it) && it.id !== 'potion', locked = it.req && !has(it.req);
    const full = it.id === 'potion' && S.php >= S.maxPhp;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'item'; b.dataset.i = i; b.style.setProperty('--i', i);
    const equipped = it.weapon && S.equip.includes(it.id);
    if (maxed) b.classList.add('owned');
    if (equipped) b.classList.add('equipped');
    else if (locked) b.classList.add('locked');
    else if (S.coins < priceOf(it)) b.classList.add('poor');
    const k = document.createElement('kbd'); k.textContent = KEYS[i];
    const nm = document.createElement('b'); nm.textContent = it.name + (maxOf(it) > 1 && it.id !== 'potion' ? ` Lv ${l + (maxed ? 0 : 1)}` : '');
    const ds = document.createElement('span'); ds.className = 'd'; ds.textContent = locked ? `ต้องมี${ITEMS.find((x) => x.id === it.req).name}ก่อน` : it.desc(Math.min(l, maxOf(it) - 1));
    const pr = document.createElement('span'); pr.className = 'p';
    const short = priceOf(it) - S.coins;
    pr.textContent = it.weapon && maxed ? (equipped ? 'ติดตั้งอยู่ · กดเพื่อถอด' : 'เก็บไว้ · กดเพื่อติดตั้ง') : maxed ? 'มีแล้ว' : full ? `${priceOf(it)} เหรียญ · พลังใจเต็มอยู่` : locked ? `${priceOf(it)} เหรียญ` : short > 0 ? `${priceOf(it)} เหรียญ · ขาดอีก ${short}` : `${priceOf(it)} เหรียญ · ซื้อได้`;
    const rl = document.createElement('span'); rl.className = 'role'; rl.dataset.r = it.role; rl.textContent = it.tag;
    const hd = document.createElement('div'); hd.className = 'hd'; hd.append(nm, rl); ds.title = ds.textContent;
    b.append(k, hd, ds, pr);
    b.insertAdjacentHTML('beforeend', icon(it.id, 'icon iicon'));
    (it.weapon ? el.wGrid : el.gGrid).append(b);
  });
}
export function buy(i) {
  const it = ITEMS[i]; if (!it) return;
  const card = itemEl(i);
  const l = lvl(it.id), maxed = l >= maxOf(it) && it.id !== 'potion', locked = it.req && !has(it.req);
  if (it.weapon && maxed) { toggleEquip(it, i); return; }
  if (maxed || locked) { SFX.nope(); card?.classList.remove('no'); void card?.offsetWidth; card?.classList.add('no'); return; }
  if (it.id === 'potion' && S.php >= S.maxPhp) { SFX.nope(); return; }
  const cost = priceOf(it);
  if (S.coins < cost) { SFX.nope(); card?.classList.remove('no'); void card?.offsetWidth; card?.classList.add('no'); return; }
  S.coins -= cost; el.coins.textContent = S.coins;
  if (it.id === 'potion') S.php = Math.min(S.maxPhp, S.php + 40);
  else S.own[it.id] = l + 1;
  if (it.id === 'heart') { S.maxPhp += 25; S.php = S.maxPhp; }
  const slotted = it.weapon && S.equip.length < SLOTS;
  if (slotted) S.equip.push(it.id);
  SFX.coin();
  const c = card ? at(card) : null;
  renderShop(); refreshKit(); updatePhp();
  if (ITEMS.filter((x) => x.weapon).every((x) => has(x.id))) unlock('arsenal');
  const st = document.createElement('span'); st.className = 'stamp'; st.textContent = it.id === 'potion' ? '+40' : it.weapon && !slotted ? 'ซื้อแล้ว · ช่องเต็ม' : 'ซื้อแล้ว!';
  itemEl(i)?.append(st);
  if (c) { burst(c.x, c.y, { r: 60 }); kira(c.x + 80, c.y - 30, { r: 14 }); sfx('kacha', c.x, c.y - 70, { size: 90, life: 0.5 }); }
}
el.items.addEventListener('click', (e) => { const b = e.target.closest('.item'); if (b) buy(+b.dataset.i); });

export function openShop(title, sub) {
  S.mode = 'shop'; SFX.musicPlay('menu', S.stage);
  const nx = stageDef();
  el.shopTitle.textContent = title;
  el.shopSub.textContent = sub;
  el.nextName.textContent = `ด่าน ${S.stage + 1}: ${nx.name}`;
  el.nextTrait.textContent = nx.trait;
  el.go.textContent = `ลุยด่าน ${S.stage + 1}`;
  renderShop(); setShopTab('w', true);
  el.shop.hidden = false;
  el.shop.scrollTop = 0;
  el.coins.textContent = S.coins;
  replay(el.items, 'enter'); later(900, () => el.items.classList.remove('enter'));
}
export function leaveShop() {
  if (S.mode !== 'shop') return;
  el.shop.hidden = true;
  later(150, startStage);
}
el.go.addEventListener('click', leaveShop);
