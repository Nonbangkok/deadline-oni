import { later } from '../core/util.js';
import { SFX } from '../audio/sfx.js';
import { ARROWS, KEYS } from '../data.js';
import { el } from '../dom.js';
import { held, S } from '../state.js';
import { floatNum } from '../combat/hit.js';
import { doPunch, eraseDigit, raiseShield, showMute, typeDigit } from '../combat/moves.js';
import { endStance, STANCE } from '../weapons/stance.js';
import { releaseSlash, startSlash } from '../weapons/sword.js';
import { startDial } from '../weapons/overdrive.js';
import { endUlt, startUlt } from '../weapons/ultimate.js';
import { startGun } from '../weapons/gun.js';
import { startBow } from '../weapons/bow.js';
import { startBomb } from '../weapons/bombs.js';
import { doFreeze } from '../weapons/ice.js';
import { comboFinisher } from '../weapons/cards.js';
import { closePop } from '../boss/gimmicks.js';
import { eventKey } from '../boss/events.js';
import { buy, leaveShop } from '../shop/shop.js';
import { UP_KEYS } from '../party/party.js';
import { hirePal, setShopTab, upPal } from '../party/party-page.js';
import { pressStart, runWinNext, winNext } from '../game/flow.js';
import { endFinisher } from '../hero/ult-finisher.js';
import { C, collKey, openColl } from '../ui/collection.js';
import { openSettings, setKey, SETS } from '../ui/settings.js';
import { perkKey, PERKS } from '../game/perks.js';
import { CARD, cardKey } from '../ui/result-card.js';
import { qteKey } from '../boss/ult-qte.js';

// ======================= keyboard =======================
const GAME_KEYS = new Set(['KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space', 'Enter', 'KeyF', 'KeyG', 'KeyR', 'KeyJ', 'KeyQ', 'KeyE', 'KeyB', 'KeyV', 'KeyC', 'ShiftLeft', 'ShiftRight']);
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.code, inOtp = e.composedPath().includes(el.otp);
  if (k === 'KeyM' && !e.repeat && !inOtp) { SFX.setMuted(!SFX.muted); showMute(); return; }
  if (SETS.open) { e.preventDefault(); if (!e.repeat || /Key[AD]/.test(k)) setKey(k); return; }
  if (CARD.open) { e.preventDefault(); if (!e.repeat) cardKey(k); return; }
  if (PERKS.open) { e.preventDefault(); if (!e.repeat) perkKey(k); return; }
  if ((k === 'KeyO' || (k === 'Escape' && el.over.hidden && !C.open && S.mode !== 'cut')) && !e.repeat && !inOtp) { e.preventDefault(); openSettings(); return; }
  if (S.mode === 'cut') { e.preventDefault(); if (k === 'Enter' && !e.repeat) endFinisher(); return; }
  if (C.open) { e.preventDefault(); collKey(k, e); return; }
  if (k === 'KeyK' && !e.repeat && el.over.hidden && ['idle', 'over', 'shop'].includes(S.mode) && !inOtp) { e.preventDefault(); openColl(); return; }
  if (!el.over.hidden) {
    if (k === 'Enter' || k === 'Space') { e.preventDefault(); if (!e.repeat) el.dlg.close?.('confirm'); }
    else if (k === 'Escape') { e.preventDefault(); el.dlg.close?.('cancel'); }
    return;
  }
  if (S.mode === 'shop') {
    if (k === 'Tab') { e.preventDefault(); if (!e.repeat) setShopTab(S.shopTab === 'p' ? 'w' : 'p'); return; }
    const party = S.shopTab === 'p';
    const pm = party && /^(?:Digit|Numpad)([1-5])$/.exec(k), um = party && /^Key([QWERT])$/.exec(k);
    const m = !party && (/^(?:Digit|Numpad)(\d)$/.exec(k) || /^Key([QWERT])$/.exec(k));
    if (pm && !e.repeat) { e.preventDefault(); hirePal(+pm[1] - 1); }
    else if (um && !e.repeat) { e.preventDefault(); upPal(UP_KEYS.indexOf(um[1])); }
    else if (m && !e.repeat) { e.preventDefault(); buy(KEYS.indexOf(m[1])); }
    else if (k === 'Enter' && !e.repeat) { e.preventDefault(); leaveShop(); }
    return;
  }
  if (GAME_KEYS.has(k)) {
    e.preventDefault();
    if (document.activeElement && document.activeElement !== document.body && !inOtp) document.activeElement.blur?.();
  }
  if (S.mode === 'won') { if ((k === 'Enter' || k === 'Space') && !e.repeat && winNext) runWinNext(); return; }
  if (S.mode !== 'fight') { if ((k === 'Enter' || k === 'Space') && !e.repeat) pressStart(); return; }
  if (S.qte) { if (!/^(Shift|Meta|Control|Alt|Tab)/.test(k)) e.preventDefault(); if (!e.repeat) { if (S.qte.kind === 'event') eventKey(k); else qteKey(k); } return; }
  // a minigame owns the keys while it runs (held keys too, for steering); Shift still drops it for the shield
  if (S.stance && !/^Shift/.test(k)) { e.preventDefault(); held.add(k); if (!e.repeat) STANCE[S.stance.type].key(S.stance, k); return; }
  if (S.pops?.length && !e.repeat) { const p = S.pops.find((x) => `Key${x.ch}` === k); if (p) { e.preventDefault(); closePop(p); return; } }
  if (/^(Digit|Numpad)\d$/.test(k)) { if (!inOtp) { e.preventDefault(); if (!e.repeat) typeDigit(k.slice(-1)); } return; }
  if (k === 'Backspace' && !inOtp) { e.preventDefault(); eraseDigit(); return; }
  if (e.repeat) return;
  held.add(k);
  if (k === 'ShiftLeft' || k === 'ShiftRight') { if (S.stance) endStance(true); raiseShield(); }
  else if (S.shield) { if (GAME_KEYS.has(k) && !ARROWS[k]) floatNum('กางโล่อยู่', 'note'); }
  else if (k === 'Space' || k === 'KeyJ') { el.punch.impact?.(); doPunch(); }
  else if (k === 'KeyF') startSlash();
  else if (k === 'KeyR') startUlt();
  else if (k === 'KeyQ') startGun();
  else if (k === 'KeyE') startBow();
  else if (k === 'KeyB') startBomb();
  else if (k === 'KeyV') doFreeze();
  else if (k === 'KeyC') comboFinisher();
  else if (k === 'KeyG') startDial();
});
addEventListener('keyup', (e) => {
  const k = e.code; held.delete(k);
  if (k === 'KeyR') endUlt();
  if (k === 'KeyG') SFX.engineStop();
});
addEventListener('blur', () => { held.clear(); releaseSlash(true); endUlt(); SFX.engineStop(); });

const PRESS = { KeyQ: 'Q', KeyE: 'E', KeyB: 'B', KeyV: 'V', KeyC: 'C', Space: 'Space', KeyJ: 'Space', ShiftLeft: 'Shift', ShiftRight: 'Shift', KeyF: 'F', KeyG: 'G', KeyR: 'R', Enter: 'Enter', Backspace: '0' };
const pressOf = (code) => PRESS[code] || (/^(Digit|Numpad)\d$/.test(code) ? '0' : null);
addEventListener('keydown', (e) => {
  const k = pressOf(e.code); if (!k || e.repeat || !el.over.hidden || S.mode === 'shop') return;
  document.querySelectorAll(`.keys span[data-k="${k}"], .card[data-key="${k}"]`).forEach((n) => {
    n.classList.add('press'); n.querySelector('.new')?.remove();
    if ('0 Space Enter B V C'.split(' ').includes(k)) later(110, () => n.classList.remove('press'));
  });
});
addEventListener('keyup', (e) => {
  const k = pressOf(e.code); if (!k) return;
  document.querySelectorAll(`.keys span[data-k="${k}"], .card[data-key="${k}"]`).forEach((n) => n.classList.remove('press'));
});
addEventListener('blur', () => document.querySelectorAll('.press').forEach((n) => n.classList.remove('press')));
