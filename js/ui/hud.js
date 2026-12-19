import { at, kira, sfx } from '../core/util.js';
import { el } from '../dom.js';
import { log, S, stageDef } from '../state.js';
import { SRC_NAME } from '../boss/gimmicks.js';

// ======================= HUD =======================
export function updateHp() {
  el.hpText.textContent = `${S.hp.toLocaleString()} / ${S.maxHp.toLocaleString()}`;
  const bw = `calc(${S.hp / S.maxHp * 100}% - ${S.hp ? 6 : 0}px)`;
  el.bossHp.querySelector('i').style.width = bw; el.bossHp.querySelector('s').style.width = bw;
  el.bossHp.classList.toggle('low', S.hp / S.maxHp <= 0.3);
}
export function updatePhp() {
  el.phpText.textContent = `${S.php} / ${S.maxPhp}`;
  const pw = `calc(${S.php / S.maxPhp * 100}% - ${S.php ? 6 : 0}px)`;
  el.phpBar.querySelector('i').style.width = pw; el.phpBar.querySelector('s').style.width = pw;
  el.phpBar.classList.toggle('low', S.php <= S.maxPhp * 0.3);
}
let ultWasReady = false;
export function updateUlt() {
  const p = Math.floor(S.ult || 0), ready = p >= 100;
  el.ultBar.querySelector('i').style.width = `calc(${p}% - ${p ? 6 : 0}px)`;
  el.ultPct.textContent = `${p}%`;
  el.ultBar.classList.toggle('ready', ready);
  el.ultLock.hidden = ready;
  el.ult.inert = true;
  if (ready && !ultWasReady && S.mode === 'fight') {
    const u = at(el.ult);
    kira(u.x - 110, u.y - 20, { r: 16 }); kira(u.x + 110, u.y + 10, { r: 12 });
    sfx('kiraan', u.x, u.y - 70, { size: 110, life: 0.8 });
    log('ท่าไม้ตายพร้อมแล้ว! กด R');
  }
  ultWasReady = ready;
}
let chipKey = '';
export function updateChips() {
  const d = stageDef(), list = [];
  if (d.armor) list.push(S.armorOff > 0 ? ['เกราะแตก!', 'hot'] : [`เกราะ ${d.armor}`, '']);
  if (d.ghost) list.push(S.ghosted ? ['ร่างผี · หมัดทะลุ', 'hot'] : ['ร่างจริง', '']);
  if (d.heal) list.push(S.sinceHit > 1.5 ? ['กำลังฟื้นเลือด', 'hot'] : ['ฟื้นเลือดได้', '']);
  if (d.gate) list.push(S.gateShut ? ['ประตูปิด · เข้าแค่ 25%', 'hot'] : ['ประตูเปิด! ตีเลย', '']);
  if (d.summon) list.push(S.pops?.length ? [`ป๊อปอัป ${S.pops.length} อัน · บอสอึดขึ้น`, 'hot'] : ['ไม่มีป๊อปอัป', '']);
  if (d.mirror) list.push(S.resist ? [`ต้านทาน${SRC_NAME[S.resist]}`, 'hot'] : ['ยังไม่ต้านทานอะไร', '']);
  if (S.frozenT > 0) list.push([`แช่แข็ง ×${S.freezeMult}`, 'hot']);
  if (S.feverT > 0) list.push(['ฟีเวอร์หมัด!', 'hot']);
  if (S.bugT > 0) list.push([`ติดบั๊ก ×${S.bugAmp || 1.2}`, 'hot']);
  const key = list.map((x) => x.join()).join('|');
  if (key === chipKey) return; chipKey = key;
  el.chips.innerHTML = '';
  list.forEach(([t, c]) => { const s = document.createElement('span'); s.textContent = t; if (c) s.className = c; el.chips.append(s); });
}
