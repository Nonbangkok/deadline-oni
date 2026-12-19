import { animeBolt, at, burst, groundSlamSmoke, impactFlash, impactRays, inkBurst, kira, later, pebble, ring, rnd, sfx, shards, starNova, ticks, yutaponCubes } from '../core/util.js';
import { calmMotion } from '../core/prefs.js';
import { SFX } from '../audio/sfx.js';
import { MOVES } from '../data.js';
import { el } from '../dom.js';
import { armed, B, bossPt, has, log, pose, replay, S, shake, stageDef } from '../state.js';
import { floatNum, hitBoss } from './hit.js';
import { chargeFx, HIT_FX, HURT_WORD, impactFrame, jaws, meteor, screenFlash } from '../fx/spectacle.js';
import { loseStars } from '../weapons/cards.js';
import { guardTake } from '../party/party.js';
import { lose } from '../game/flow.js';
import { heroAct } from '../hero/hero.js';
import { perfWin, perk } from '../game/perks.js';
import { updatePhp, updateUlt } from '../ui/hud.js';

// ======================= the boss attacks =======================
export function pickAttack() {
  const d = stageDef();
  if (S.forceNext) { const k = S.forceNext; S.forceNext = ''; return k; }
  const pool = S.phase >= 2 ? [...new Set([...d.moves, 'barrage', ...(S.newMoves || [])])] : d.moves;
  const opts = pool.length > 1 ? pool.filter((k) => k !== S.lastKind) : pool;
  return (S.lastKind = opts[Math.floor(rnd(0, opts.length))]);
}
export function setAlert(on) {
  el.alert.hidden = !on;
  el.arena.classList.toggle('danger', on);
  el.player.classList.toggle('targeted', on);
  el.vign.classList.toggle('on', on && !calmMotion);
  el.boss.classList.toggle('charging', on);
  if (!on) { B.warn.to = 0; S.alertKey = ''; }
}
export function bossAttack(kind) {
  const d = stageDef();
  log(`${d.name} ใช้ “${MOVES[kind]}”!`);
  B.sq.x = 1.22; B.sq.to = 1; pose(`hit-${kind}`);
  const hard = S.phase >= 2 ? 1.3 : 1;
  S.hitLag = 0;
  if (kind === 'barrage') { [0, 240, 480].forEach((t, i) => later(t, () => landHit(Math.round(d.dmg * 0.5 * hard), kind, i))); return 0.55; }
  if (kind === 'double') { [0, 650].forEach((t, i) => later(t, () => landHit(Math.round(d.dmg * hard), kind, i))); return 0.75; }
  if (kind === 'rush') { [0, 180, 360, 540].forEach((t, i) => later(t, () => landHit(Math.round(d.dmg * 0.42 * hard), kind, i))); return 0.65; }
  if (kind === 'nova') { landHit(Math.round(d.dmg * 1.6 * hard), kind); return 0.2; }
  const hits = (times, mult, lag = 0) => { S.hitLag = lag; times.forEach((t, i) => later(t + lag * 1000, () => landHit(Math.round(d.dmg * mult * hard), kind, i))); };
  if (kind === 'rain') {
    // five burning e-mails fall on you; each lands 0.16 s after it appears
    for (let i = 0; i < 5; i++) later(i * 115, () => meteor(i));
    hits([0, 115, 230, 345, 460], 0.34, 0.16); return 0.8;
  }
  if (kind === 'charge') { chargeFx(); hits([0], 1.55); return 0.5; }
  if (kind === 'spin') { hits([0, 200, 400], 0.55); return 0.6; }
  if (kind === 'quake') { hits([0, 320], 0.8); return 0.55; }
  if (kind === 'laser') { hits([0, 130, 260, 390], 0.4); return 0.55; }
  if (kind === 'bite') { jaws(); hits([0], 1.6, 0.12); return 0.45; }
  S.hitLag = 0;
  landHit(Math.round(d.dmg * 1.3 * hard), kind);
  return 0.1;
}

function landHit(dmg, kind, idx = 0) {
  if (S.mode !== 'fight') return;
  const b = bossPt(), p = at(el.phpBar, 0.5, 0.5), s = at(el.shield, 0.5, 0.5);
  if (!S.shield && guardTake(idx, b)) return;
  const target = S.shield ? s : p;
  (HIT_FX[kind] || HIT_FX.beam)(b, target, idx, !!S.shield);
  if (kind === 'nova' && idx === 0) { starNova(target.x, target.y, { r: 170, life: 0.45 }); impactRays(target.x, target.y, { innerR: 80, outerR: 260, life: 0.4 }); }
  if (S.shield) {
    burst(s.x, s.y, { r: 72 }); shards(s.x, s.y, { n: 9, speed: 240 }); ticks(s.x, s.y, { n: 5, r: 40, len: 16 });
    if (!calmMotion) { ring(s.x, s.y, { rx: 90, ry: 90, w: 7, life: 0.35 }); for (let i = 0; i < 4; i++) pebble(s.x + rnd(-20, 20), s.y, { size: 7, vy: rnd(-240, -140), drift: 170, life: 0.7 }); }
    sfx('gachan', s.x, s.y - 90, { size: 110, life: 0.6 });
    SFX.block();
    // raised just before the blow: a perfect block
    const perfect = idx === 0 && S.stageT - S.shieldAt - (S.hitLag || 0) <= perfWin() + 0.03;
    if (perfect) { S.perfects = (S.perfects || 0) + 1; S.runPerfects = (S.runPerfects || 0) + 1; }
    if (perk('iron') && idx === 0) { S.php = Math.min(S.maxPhp, S.php + 3); updatePhp(); }
    if (armed('ult')) S.ult = Math.min(100, S.ult + (perfect ? 15 : 8));
    updateUlt();
    S.blockCoins = (S.blockCoins || 0) + (perfect ? 4 : 2);
    const reflect = (perfect ? (has('shieldUp') ? 50 : 25) : (has('shieldUp') ? 25 : 0)) * (perk('mirror') ? 2 : 1);
    if (perfect) {
      impactFlash(s.x, s.y, { r: 110 }); kira(s.x + 70, s.y - 60, { r: 16 }); floatNum('กันเป๊ะ!', 'crit'); SFX.spell();
      starNova(s.x, s.y, { r: 150, life: 0.4 }); impactRays(s.x, s.y, { innerR: 70, outerR: 240, life: 0.4 }); kira(s.x - 80, s.y - 30, { r: 12 });
      sfx('kiraan', s.x - 40, s.y - 150, { size: 120, life: 0.6 }); screenFlash('pink'); impactFrame();
    }
    if (reflect) later(160, () => { animeBolt(s.x, s.y, b.x, b.y, { width: perfect ? 14 : 10, color: 'pink', life: 0.25 }); hitBoss(reflect, { src: 'reflect' }); });
    if (idx === 0) log(perfect ? `กันเป๊ะ! สะท้อน ${reflect} +4 เหรียญ` : 'กันได้! +2 เหรียญ');
    return;
  }
  if (['stomp', 'nova', 'quake', 'charge'].includes(kind)) groundSlamSmoke(p.x, p.y + 40, { halfW: 170, height: 120 });
  inkBurst(p.x, p.y, { r: 110, spikes: 14, life: 0.32 });
  yutaponCubes(p.x, p.y, { n: 6, speed: 220, size: 12, life: 0.6 });
  const heavy = ['stomp', 'nova', 'charge', 'bite', 'quake'].includes(kind) && idx === 0;
  screenFlash('hurt'); if (heavy) { impactFrame(); impactRays(p.x, p.y, { innerR: 70, outerR: 260, life: 0.38 }); }
  sfx(HURT_WORD[kind] || 'bachi', p.x, p.y - 80, { size: heavy ? 160 : 130, life: 0.6 });
  SFX.hurt();
  replay(el.player, 'ouch'); heroAct('hurt');
  S.php = Math.max(0, S.php - dmg); S.combo = 0; S.comboT = 0; S.hitTaken++; loseStars();
  shake(heavy ? 16 : 8);
  updatePhp();
  if (S.php <= 0) lose();
}
