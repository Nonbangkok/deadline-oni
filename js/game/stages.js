import { at, focusLines, groundSlamSmoke, later, sfx } from '../core/util.js';
import { calmMotion } from '../core/prefs.js';
import { SFX } from '../audio/sfx.js';
import { P_BASE, PACE, setBody, STAGES } from '../data.js';
import { el } from '../dom.js';
import { B, bossPt, log, newCode, noteFar, pose, S, screenT, shake, stageDef } from '../state.js';
import { setAlert } from '../combat/boss-attack.js';
import { setShield } from '../combat/moves.js';
import { FREEZE } from '../weapons/common.js';
import { paintSlashKeys } from '../weapons/sword.js';
import { clearWeapons } from '../weapons/cards.js';
import { refreshKit } from '../shop/kit.js';
import { renderParty } from '../party/party.js';
import { heroAct } from '../hero/hero.js';
import { renderPerkRow } from './perks.js';
import { updateHp, updatePhp, updateUlt } from '../ui/hud.js';

// ======================= run & stages =======================
export function beginGame() {
  Object.assign(S, { perks: [], runPerfects: 0, earned: 0, stage: 0, coins: 0, total: 0, maxCombo: 0, own: { punch: 0, heart: 0 }, equip: [], pals: {}, party: [], sawParty: false, maxPhp: P_BASE, php: P_BASE, ult: 0 });
  el.coins.textContent = 0; 
  refreshKit(); renderPerkRow();
  startStage();
}

export function startStage() {
  const d = stageDef();
  clearWeapons();
  SFX.musicPlay('fight', S.stage, d.bonus ? 2 : 1);
  Object.assign(S, { beatT: 0, beatN: 0, lastBeatIdx: -9, feverT: 0, stance: null, dialZone: 0, magicIdle: 0, freezeMult: FREEZE.mult,
    gateT: 0, gateShut: false, pops: [], popT: 3, popHurt: 0, hist: [], resist: '', resistT: 0, cast: null, castCd: 6, bonusT: d.bonus || 0, ultFiring: false, codeKind: 'norm',
    gunCd: 0, bowCd: 0, bombCd: 0,
    frozenT: 0, freezeCd: 0, stars: 0, lastSrc: '', atkN: 0, nextEvent: 3, lastEvent: '', mode: 'fight', maxHp: d.hp, hp: d.hp, combo: 0, comboT: 0, clock: 0, period: d.period * PACE, phase: 1, warned: false,
    dialCd: 0, dialV: 0, stageT: 0, slashG: null, lastPunch: 0, slashing: false, slashC: 0, slashCd: 0, sinceHit: 0, healAcc: 0,
    ghostT: 0, ghosted: false, spellChain: 0, lastSpell: -99, armorOff: 0, attackEnd: 0, hitTaken: 0,
    qte: null, ultPending: false, ultMarks: d.ult ? [...d.ult.marks] : [], shieldT: 0, shieldCd: 0, shieldAt: -99,
    perfects: 0, secondUsed: false, regenT: 0, graceT: 0, finished: false, forceNext: '', newMoves: [], heroKO: false, morphT: 0, palSt: {}, bugT: 0, guardWin: 0, nurseSOS: false });
  el.boss.dataset.look = d.look;
  setBody(d.body);
  el.boss.classList.remove('mad', 'inv', 'ghosted', 'gated', 'p2', 'p3', 'bugged'); renderParty(); setAlert(false); pose(''); heroAct('');
  el.stage.dataset.env = d.env || '';
  setShield(false);
  el.cardFace.hidden = true; el.comboStars.hidden = false; el.ultGame.hidden = true; paintSlashKeys();
  el.stageTag.textContent = d.bonus ? `โบนัส · ${S.stage + 1}/${STAGES.length}` : `ด่าน ${S.stage + 1}/${STAGES.length}`;
  el.bossName.textContent = d.name;
  el.trait.textContent = d.trait;
  el.startWrap.hidden = true;
  B.sc.x = 1; B.sc.to = 1; B.dy.x = calmMotion ? 0 : -innerHeight * 0.7; B.dy.to = 0;
  el.otp.clearAll?.(); el.dial.setValue?.(0, false); el.ult.reset?.(); el.slash.value = 0;
  el.comboStars.value = 0;
  newCode(); updateHp(); updatePhp(); updateUlt(); refreshKit(true); noteFar();
  el.coins.textContent = S.coins;
  showBanner(`ด่าน ${S.stage + 1}`, d.name);
  later(calmMotion ? 0 : 300, () => {
    const c = bossPt(), f = at(el.boss, 0.5, 0.95);
    groundSlamSmoke(f.x, f.y, { halfW: 200, height: 120, life: 0.6 });
    shake(10); SFX.thud();
    focusLines(c.x, c.y, { rx: 170, ry: 170, outer: 900, n: 60, life: 0.55 });
    sfx('gogo', c.x, c.y - 210, { size: 150, life: 1 });
    B.sq.x = 1.25; B.sq.to = 1;
  });
  log(`ด่าน ${S.stage + 1}: ${d.name} ปรากฏตัว!`);
}

export function showBanner(big, small, kind) {
  el.banner.classList.toggle('win', kind === 'win'); el.banner.classList.toggle('ult', kind === 'ult');
  el.banner.innerHTML = '';
  el.banner.append(big);
  if (small) { const s = document.createElement('small'); s.textContent = small; el.banner.append(s); }
  B.banner.x = kind ? 2.4 : 0; B.banner.to = 1; screenT.banner = kind ? 1.4 : 1.5;
}
