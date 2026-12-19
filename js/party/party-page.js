import { $, at, burst, kira, later, mkEl, sfx } from '../core/util.js';
import { SFX } from '../audio/sfx.js';
import { el } from '../dom.js';
import { log, replay, S } from '../state.js';
import { renderShop } from '../shop/shop.js';
import { PAL, PAL_MAX, palLv, PALS, palSvg, PARTY_SLOTS, pv, renderParty, UP_KEYS } from './party.js';

// ---- the party page in the shop ----
function paintPartyTab() {
  const c = $('#partyCount');
  c.textContent = S.sawParty ? `${S.party.length}/${PARTY_SLOTS}` : 'ใหม่!'; c.classList.toggle('new', !S.sawParty);
}
export function setShopTab(t, quiet) {
  S.shopTab = t;
  const pg = $('#partyPage');
  el.items.hidden = t !== 'w'; pg.hidden = t !== 'p';
  document.querySelectorAll('.shoptabs .tab').forEach((b) => { const on = b.dataset.tab === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  if (t === 'p') { S.sawParty = true; renderPalShop(); replay(pg, 'enter'); later(900, () => pg.classList.remove('enter')); }
  else if (!quiet) { renderShop(); replay(el.items, 'enter'); later(900, () => el.items.classList.remove('enter')); }
  paintPartyTab();
  if (!quiet) SFX.tick(t === 'p' ? 7 : 4);
}
function renderPalShop(warn) {
  const g = $('#palGrid'); g.innerHTML = '';
  el.shopCoins.textContent = S.coins;
  $('#palSlots').innerHTML = Array.from({ length: PARTY_SLOTS }, (_, k) => S.party[k] ? `<i title="${PAL[S.party[k]].name}">${palSvg(S.party[k], '', true)}</i>` : '<i class="empty"></i>').join('');
  PALS.forEach((p, i) => {
    const l = palLv(p.id), own = l > 0, on = S.party.includes(p.id), v = pv(p.id);
    const b = mkEl('button', 'item palcard'); b.type = 'button'; b.dataset.i = i; b.style.setProperty('--i', i);
    if (on) b.classList.add('equipped'); else if (own) b.classList.add('owned'); else if (S.coins < p.price) b.classList.add('poor');
    const port = mkEl('div', 'pport'); port.innerHTML = palSvg(p.id, 'palart');
    const hd = mkEl('div', 'hd'), rl = mkEl('span', 'role', p.tag); rl.dataset.r = p.role;
    const stars = mkEl('span', 'pstars'); for (let k = 1; k <= PAL_MAX; k++) stars.append(mkEl('i', k <= l ? 'on' : ''));
    hd.append(mkEl('b', '', own ? `${p.name} Lv ${l}` : p.name), rl);
    const txt = p.desc(v), ds = mkEl('span', 'd', txt); ds.title = txt;
    const short = p.price - S.coins;
    b.append(mkEl('kbd', '', String(i + 1)), port, stars, hd, mkEl('small', 'job', p.job), ds,
      mkEl('span', 'p', on ? 'อยู่ในปาร์ตี้ · กดเพื่อให้พัก' : own ? 'พักอยู่ · กดเพื่อเรียกเข้าปาร์ตี้' : short > 0 ? `จ้าง ${p.price} เหรียญ · ขาดอีก ${short}` : `จ้าง ${p.price} เหรียญ`));
    // upgrade strip: Q–T, shows what the next level gives
    const upc = p.up[l - 1], upk = mkEl('kbd', '', UP_KEYS[i]);
    const upl = mkEl('span', 'pup'); upl.dataset.up = i;
    if (!own) upl.classList.add('off'), upl.append(upk, ` จ้างก่อนถึงอัปเลเวลได้`);
    else if (l >= PAL_MAX) upl.classList.add('max'), upl.append('เลเวลสูงสุดแล้ว ★');
    else {
      const nx = p.lv[l], diff = Object.keys(nx).filter((key) => nx[key] !== v[key]).map((key) => PAL_STAT[key](v[key], nx[key])).join(' · ');
      if (S.coins < upc) upl.classList.add('poor');
      upl.append(upk, ` อัป Lv ${l + 1} · ${upc} เหรียญ`, mkEl('small', '', diff));
    }
    b.append(upl);
    g.append(b);
  });
  paintPartyTab();
  if (warn) replay($('#palInfo'), 'full');
}
const PAL_STAT = {
  cd: (a, b) => `ทุก ${a}→${b} วิ`, dmg: (a, b) => `แรง ${a}→${b}`, coin: (a, b) => `เหรียญ ${a}→${b}`, heal: (a, b) => `ฟื้น ${a}→${b}`,
  sos: (a, b) => `ฉุกเฉิน ${a}→${b}`, amp: (a, b) => `บั๊ก +${Math.round((a - 1) * 100)}→${Math.round((b - 1) * 100)}%`, dur: (a, b) => `นาน ${a}→${b} วิ`,
};
export function upPal(i) {
  const p = PALS[i]; if (!p) return;
  const card = () => document.querySelector(`#palGrid .palcard[data-i="${i}"]`);
  const l = palLv(p.id), cost = p.up[l - 1];
  if (!l || l >= PAL_MAX || S.coins < cost) { SFX.nope(); replay(card(), 'no'); return; }
  S.coins -= cost; S.pals[p.id] = l + 1; el.coins.textContent = S.coins;
  SFX.coin(); SFX.unlock();
  renderPalShop(); renderParty();
  card()?.append(mkEl('span', 'stamp', `Lv ${l + 1}!`));
  const c = at(card(), 0.5, 0.3);
  burst(c.x, c.y, { r: 80 }); kira(c.x - 60, c.y - 30, { r: 14 }); kira(c.x + 60, c.y - 40, { r: 12 }); sfx('kiraan', c.x, c.y - 90, { size: 100, life: 0.55 });
}
export function hirePal(i) {
  const p = PALS[i]; if (!p) return;
  const card = () => document.querySelector(`#palGrid .palcard[data-i="${i}"]`);
  const stamp = (t) => card()?.append(mkEl('span', 'stamp', t));
  if (S.pals[p.id]) {
    const on = S.party.includes(p.id);
    if (!on && S.party.length >= PARTY_SLOTS) { SFX.nope(); replay(card(), 'no'); replay($('#palInfo'), 'full'); return; }
    S.party = on ? S.party.filter((x) => x !== p.id) : [...S.party, p.id];
    SFX.clank(); renderPalShop(); renderParty(); stamp(on ? 'พักก่อนนะ' : 'เข้าปาร์ตี้!');
    return;
  }
  if (S.coins < p.price) { SFX.nope(); replay(card(), 'no'); return; }
  S.coins -= p.price; S.pals[p.id] = 1; el.coins.textContent = S.coins;
  const joined = S.party.length < PARTY_SLOTS; if (joined) S.party.push(p.id);
  SFX.coin();
  renderPalShop(); renderParty(); stamp(joined ? 'เข้าปาร์ตี้!' : 'จ้างแล้ว · ปาร์ตี้เต็ม');
  const c = at(card(), 0.5, 0.3);
  burst(c.x, c.y, { r: 70 }); kira(c.x + 70, c.y - 40, { r: 14 }); sfx('kiraan', c.x, c.y - 90, { size: 90, life: 0.5 });
  if (PALS.every((x) => S.pals[x.id])) log('จ้างครบทุกคนแล้ว!');
}
$('#palGrid').addEventListener('click', (e) => { const u = e.target.closest('.pup'); if (u) { upPal(+u.dataset.up); return; } const b = e.target.closest('.palcard'); if (b) hirePal(+b.dataset.i); });
document.querySelectorAll('.shoptabs .tab').forEach((b) => b.addEventListener('click', () => setShopTab(b.dataset.tab)));
