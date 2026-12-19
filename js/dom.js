import { $ } from './core/util.js';

// ======================= elements =======================
export const el = {
  game: $('#game'), boss: $('#boss'), body: $('#body'), bodySh: $('#bodySh'), face: $('#face'), hurt: $('#hurt'), hand: $('#hand'),
  warn: $('#warn'), warnNum: $('#warnNum'), alert: $('#alert'), alertText: $('#alertText'), chips: $('#chips'),
  combo: $('#combo'), banner: $('#banner'), stage: $('#stage'), intent: $('#intent'), intent2: $('#intent2'), trait: $('#trait'),
  hpText: $('#hpText'), bossHp: $('#bossHp'), stageTag: $('#stageTag'), bossName: $('#bossName'), coins: $('#coins'),
  vfx: $('#vfx'), vign: $('#vign'),
  start: $('#start'), startWrap: $('#startWrap'), startHint: $('#startHint'), shield: $('#shield'), moves: $('#moves'), log: $('#log'),
  arena: $('#arena'), player: $('#player'), phpBar: $('#phpBar'), phpText: $('#phpText'),
  punch: $('#punch'), slash: $('#slash'), otp: $('#otp'), code: $('#code'), dial: $('#dial'), dialLock: $('#dialLock'),
  ult: $('#ult'), ultLock: $('#ultLock'), qteBox: $('#qteBox'), slotInfo: $('#slotInfo'),
  gunCdBar: $('#gunCd'), gunState: $('#gunState'), bowCdBar: $('#bowCd'), bowState: $('#bowState'), bombCdBar: $('#bombCd'), bombState: $('#bombState'),
  freezeLock: $('#freezeLock'), freezeState: $('#freezeState'), comboStars: $('#comboStars'), comboState: $('#comboState'),
  punchCard: $('#punchCard'), beatRing: $('#beatRing'), beatInfo: $('#beatInfo'), slashArrows: $('#slashArrows'), codeTag: $('#codeTag'),
  rpm: $('#rpm'), rpmZone: $('#rpmZone'), rpmNeedle: $('#rpmNeedle'), rpmFill: $('#rpmFill'), ultGame: $('#ultGame'), hiway: $('#hiway'), ultScore: $('#ultScore'),
  cast: $('#cast'), castText: $('#castText'), castFill: $('#castFill'), 
  cardFace: $('#cardFace'), ultBar: $('#ultBar'), ultPct: $('#ultPct'), wallet: $('#wallet'), teaser: $('#teaser'), teaserText: $('#teaserText'), tagPunch: $('#tagPunch'), tagSlash: $('#tagSlash'), tagMagic: $('#tagMagic'),
  over: $('#over'), dlg: $('#dlg'), best: $('#best'), mute: $('#mute'),
  qte: $('#qte'), qteName: $('#qteName'), qteKeys: $('#qteKeys'), qteBar: $('#qteBar'), qteHint: $('#qteHint'), shieldState: $('#shieldState'),
  tZone: $('#tZone'), tPerf: $('#tPerf'), tMark: $('#tMark'),
  shop: $('#shop'), shopTitle: $('#shopTitle'), shopSub: $('#shopSub'), shopCoins: $('#shopCoins'), items: $('#items'), wGrid: $('#wGrid'), gGrid: $('#gGrid'), slotBar: $('#slotBar'),
  nextName: $('#nextName'), nextTrait: $('#nextTrait'), go: $('#go'),
};

const skin = (node, css) => { if (!node.shadowRoot) return; const st = document.createElement('style'); st.textContent = css; node.shadowRoot.append(st); };
skin(el.otp, '.demo-btn{display:none!important}');
skin(el.ult, '.demo-btn{display:none!important}');
skin(el.dial, '.presets{display:none!important}');
skin(el.dlg, '.trig{display:none!important}');
skin(el.log, '.add-btn{display:none!important}');
if (el.log.renderStack) {
  el.log.items = ['รอเริ่มการต่อสู้'];
  el.log.renderStack();
  el.log.shadowRoot.querySelector('.empty').textContent = 'ยังไม่มีเหตุการณ์';
  el.log.shadowRoot.querySelector('.clear').textContent = 'ล้างบันทึก';
}
$('#ticks').innerHTML = Array.from({ length: 12 }, (_, i) => {
  const a = i / 12 * Math.PI * 2, r0 = i % 3 ? 16 : 13, r1 = 19;
  return `<line class="tk" x1="${120 + Math.sin(a) * r0}" y1="${192 - Math.cos(a) * r0}" x2="${120 + Math.sin(a) * r1}" y2="${192 - Math.cos(a) * r1}"/>`;
}).join('');
