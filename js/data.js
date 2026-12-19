// ======================= data =======================
export const BODY = {
  round: 'M120 34C172 34 206 72 206 128C206 186 172 222 120 222C68 222 34 186 34 128C34 72 68 34 120 34Z',
  slime: 'M120 50C170 50 206 100 210 160C214 200 206 222 190 222C182 222 180 210 172 210C164 210 164 226 150 226C138 226 140 212 120 212C100 212 102 226 90 226C76 226 76 210 68 210C60 210 58 222 50 222C34 222 26 200 30 160C34 100 70 50 120 50Z',
  ghost: 'M120 34C172 34 206 72 206 128L206 226L184 210L162 226L140 210L120 226L100 210L78 226L56 210L34 226L34 128C34 72 68 34 120 34Z',
  robot: 'M62 44H178Q206 44 206 72V196Q206 222 178 222H62Q34 222 34 196V72Q34 44 62 44Z',
  wall: 'M40 60H64V40H88V60H108V40H132V60H152V40H176V60H200V222H40Z',
  gem: 'M120 30L204 80V176L120 226L36 176V80Z',
  chest: 'M44 92C44 52 76 40 120 40C164 40 196 52 196 92V214Q196 222 188 222H52Q44 222 44 214Z',
};
export function setBody(k) { for (const id of ['body', 'bodySh', 'bodyIn', 'bodyLine', 'bodyClipP']) document.getElementById(id).setAttribute('d', BODY[k]); }
// each monster plays differently; hp and damage were tuned against the kit you can afford by then
export const STAGES = [
  { name: 'เดดไลน์อสูร', look: 'oni', body: 'round', env: 'grid', hp: 400, period: 6.5, dmg: 12, moves: ['stomp', 'beam'], reward: 70,
    ult: { name: 'เดดไลน์พรุ่งนี้เช้า', type: 'seq', n: 4, time: 3.6, marks: [0.5] }, events: ['dash'],
    trait: 'อสูรพื้นฐาน · กด Shift ตอนเข็มเข้าช่อง · เข้าช่องชมพูคือกันเป๊ะ' },
  { name: 'สไลม์อีเมลขยะ', look: 'slime', body: 'slime', env: 'stripes', hp: 500, period: 3.9, warn: 1.6, dmg: 5, moves: ['barrage', 'beam'], reward: 80,
    ult: { name: 'อีเมลถล่ม 999 ฉบับ', type: 'mash', n: 14, time: 3.0, marks: [0.6, 0.25] }, events: ['minions', 'dash'],
    trait: 'ตีถี่แต่เบา · เตือนแค่ 1.6 วิ' },
  { name: 'อสูรประชุมไม่จบ', look: 'meet', body: 'round', env: 'dots', hp: 900, period: 5.6, dmg: 13, moves: ['beam', 'stomp', 'barrage'], reward: 100, heal: 12,
    ult: { name: 'ประชุมต่ออีกชั่วโมง', type: 'seq', n: 5, time: 3.4, marks: [0.66, 0.33] }, events: ['simon', 'minions'],
    trait: 'ฟื้นเลือดเองถ้าไม่โดนตีเกิน 1.5 วิ · ตีให้ต่อเนื่อง' },
  { name: 'ป้อมไฟร์วอลล์', look: 'wall', body: 'wall', env: 'bricks', hp: 850, period: 5.8, dmg: 13, moves: ['stomp', 'beam'], reward: 110, gate: true,
    ult: { name: 'บล็อกทุกพอร์ต', type: 'seq', n: 5, time: 3.3, marks: [0.66, 0.33] }, events: ['rally', 'dash'],
    trait: 'ปิดประตูเป็นช่วง ๆ ตอนปิดโดนแค่ 25% · ตีตอนเปิด หรือใช้ธนู/ระเบิด/ไพ่ที่ทะลุได้ · แช่แข็งตอนเปิดค้างไว้ได้' },
  { name: 'หีบสมบัติโบนัส', look: 'chest', body: 'chest', env: 'rays', bonus: 15, hp: 900, period: 9999, dmg: 0, moves: ['stomp'], reward: 0, ult: null, events: [],
    trait: 'ด่านโบนัส 15 วิ · หีบไม่ตีกลับ · ทุบให้แรงที่สุด ได้เหรียญตามดาเมจ ทุบแตกได้เพิ่ม 40' },
  { name: 'ผีบั๊กหลอน', look: 'ghost', body: 'ghost', env: 'night', hp: 1100, period: 5.4, dmg: 14, moves: ['beam', 'stomp'], reward: 120, ghost: true,
    ult: { name: 'บั๊กผีหลอกตอนดีพลอย', type: 'seq', n: 5, time: 3.0, marks: [0.66, 0.33] }, events: ['rally', 'dash'],
    trait: 'กลายเป็นร่างผีเป็นช่วง ๆ หมัดจะทะลุ · ใช้อาวุธอื่น' },
  { name: 'ราชินีป๊อปอัป', look: 'queen', body: 'round', env: 'windows', hp: 1250, period: 5.6, dmg: 13, moves: ['beam', 'barrage'], reward: 130, summon: true,
    ult: { name: 'โฆษณาเต็มจอ', type: 'mash', n: 16, time: 3.0, marks: [0.6, 0.3] }, events: ['minions', 'tug'],
    trait: 'เรียกป๊อปอัปมาบังจอ ยิ่งเยอะยิ่งอึดและกัดพลังใจ · พิมพ์ตัวอักษรบนป๊อปอัปเพื่อปิด' },
  { name: 'หุ่นเซิร์ฟเวอร์ล่ม', look: 'robot', body: 'robot', env: 'stripes', hp: 1400, period: 5.8, dmg: 16, moves: ['stomp', 'beam'], reward: 140, armor: 5,
    ult: { name: 'เซิร์ฟเวอร์ระเบิด', type: 'mash', n: 18, time: 3.0, marks: [0.66, 0.33] }, events: ['wires', 'rally'],
    trait: 'เกราะลดดาเมจ 5 ทุกครั้ง · โดนทีเดียว 60 ขึ้นไปเกราะแตก 6 วิ' },
  { name: 'อสูรกระจกเงา', look: 'mirror', body: 'gem', env: 'shine', hp: 1600, period: 5.4, dmg: 14, moves: ['beam', 'stomp', 'barrage'], reward: 150, mirror: true,
    ult: { name: 'สะท้อนทุกอย่าง', type: 'seq', n: 6, time: 3.2, marks: [0.66, 0.33] }, events: ['simon', 'wires'],
    trait: 'ใช้อาวุธเดิมซ้ำ ๆ จะโดนต้านทาน เหลือแค่ 30% · สลับอาวุธเข้าไว้' },
  { name: 'อสูรขอแก้งาน', look: 'cyclops', body: 'round', env: 'dots', hp: 1850, period: 5.6, dmg: 13, moves: ['double', 'beam', 'stomp'], reward: 160,
    ult: { name: 'แก้งานรอบที่ 12', type: 'seq', n: 6, time: 3.2, marks: [0.66, 0.33] }, events: ['tug', 'simon'],
    trait: 'ชอบตีสองจังหวะ · ช่องกันแคบ ต้องกดให้ชิดจังหวะ' },
  { name: 'นาฬิกาปลุกย้อนเวลา', look: 'clock', body: 'round', env: 'rays', hp: 2000, period: 5.4, dmg: 15, moves: ['stomp', 'beam', 'double'], reward: 170, cast: true,
    ult: { name: 'ตื่นสายไม่ได้!', type: 'seq', n: 6, time: 3.0, marks: [0.66, 0.33] }, events: ['dash', 'wires', 'tug'],
    trait: 'ร่ายย้อนเวลาฟื้นเลือด 12% · ตีให้ถึง 120 ระหว่างร่าย หรือระเบิด/แช่แข็งใส่เพื่อขัด' },
  { name: 'หีบสมบัติทองคำ', look: 'chest', body: 'chest', env: 'rays', bonus: 15, hp: 1800, period: 9999, dmg: 0, moves: ['stomp'], reward: 0, ult: null, events: [],
    trait: 'ด่านโบนัส 15 วิ · หีบใหญ่ขึ้น เหรียญมากขึ้น · จัดเต็มทุกอาวุธ' },
  { name: 'ราชาบั๊ก', look: 'bug', body: 'round', env: 'night', hp: 2300, period: 5.2, dmg: 16, moves: ['stomp', 'beam', 'barrage', 'double'], reward: 180, enrageAt: 0.6,
    ult: { name: 'บั๊กพันตัว', type: 'seq', n: 6, time: 3.0, marks: [0.7, 0.45, 0.2] }, events: ['minions', 'wires', 'rally'],
    trait: 'ใช้ทุกท่า · โกรธตั้งแต่เลือดเหลือ 60%' },
  { name: 'จ้าวเดดไลน์', look: 'final', body: 'round', env: 'rays', hp: 3000, period: 5, dmg: 18, moves: ['stomp', 'beam', 'barrage', 'double'], reward: 300, armor: 2, heal: 6, rage2: true,
    ult: { name: 'เดดไลน์นิรันดร์', type: 'seq', n: 7, time: 3.0, marks: [0.75, 0.5, 0.25] }, events: ['dash', 'minions', 'rally', 'simon', 'wires', 'tug'],
    trait: 'บอสใหญ่ · เกราะ 2 ฟื้นเลือด และโกรธสองขั้น' },
];
export const MOVES = { stomp: 'กระทืบเดดไลน์', beam: 'ลำแสงโอที', barrage: 'ประชุมรัว ๆ', double: 'ขอแก้สองรอบ', rush: 'ทวงงานรัวไม่ยั้ง', nova: 'ระเบิดเดดไลน์',
  rain: 'ฝนอีเมลถล่ม', charge: 'พุ่งชนเต็มแรง', spin: 'พายุหมุนงานด่วน', quake: 'แผ่นดินไหวงานล้น', laser: 'เลเซอร์จ้องเขม็ง', bite: 'งับเดดไลน์' };
// how many blows each move throws, shown on the warning so you know how long to hold the shield
export const MOVE_TIP = { stomp: 'ทีเดียวหนัก', beam: 'ทีเดียว', barrage: '3 ครั้ง', double: '2 ครั้ง', rush: '4 ครั้ง', nova: 'ทีเดียวหนักมาก',
  rain: '5 ลูก', charge: 'ทีเดียวหนักมาก', spin: '3 ครั้ง', quake: '2 ครั้ง', laser: '4 ครั้ง', bite: 'ทีเดียวหนักมาก' };
// moves each boss gets on top of its basics, so every fight plays differently
const EXTRA_MOVES = { oni: ['charge'], slime: ['rain'], meet: ['spin', 'rain'], wall: ['quake', 'charge'], ghost: ['spin', 'bite'], queen: ['rain', 'laser'],
  robot: ['laser', 'quake'], mirror: ['laser', 'spin'], cyclops: ['laser', 'bite'], clock: ['spin', 'quake'], bug: ['bite', 'charge', 'rain'], final: ['rain', 'quake', 'bite', 'laser', 'charge'] };
for (const d of STAGES) if (!d.bonus && EXTRA_MOVES[d.look]) d.moves = [...d.moves, ...EXTRA_MOVES[d.look]];
// the move each boss learns in its second form (the final boss learns the other one in its third)
export const P2_MOVE = { oni: 'nova', slime: 'rush', meet: 'rush', wall: 'nova', ghost: 'rush', queen: 'rush', robot: 'nova', mirror: 'nova', cyclops: 'rush', clock: 'nova', bug: 'rush', final: 'nova' };
// the shield stays up for a moment, then needs a breather; level 2 of the shield upgrade makes it sturdier
export const SHIELD = [{ up: 1.0, cd: 1.2 }, { up: 1.0, cd: 1.2 }, { up: 1.4, cd: 0.8 }], PERFECT = 0.3;
export const HIT_SPAN = { barrage: 0.48, double: 0.65, rush: 0.54, rain: 0.62, spin: 0.4, quake: 0.32, laser: 0.39, bite: 0.12 }; // the last blow lands this long after the first
// each boss's own ultimate: the shield can't stop it, only answering the prompt can
export const ARROWS = { KeyW: 'W', KeyS: 'S', KeyA: 'A', KeyD: 'D' };
export const ARROW_ALIAS = {};
// one action at a time: holding F, D or R ties up your hands, so punching can't ride along on a charge
export const PUNCH = [4, 5, 6], SLASH = [[14, 48], [20, 70]], MAGIC = [120, 160], CHAIN_STEP = 0.1, CHAIN_MAX = 3, CHAIN_WINDOW = 2.5;
export const ITEMS = [
  { id: 'slash', role: 'melee', tag: 'ประชิด · ปุ่ม F', weapon: true, name: 'ดาบ', desc: () => 'F แล้วกด W A S D ตาม 4 ทิศ ทิศละ 10 · ท่าปิด 30 · จบใน 1 วิได้ท่าปิดสายฟ้า 42', price: () => 60 },
  { id: 'dial', role: 'melee', tag: 'ประชิด · ปุ่ม G', weapon: true, name: 'โอเวอร์ไดรฟ์', desc: () => 'ค้าง G เร่งรอบ กด W เข้าเกียร์ตอนเข็มเข้าโซน ครบ 4 เกียร์พุ่งชน 40–220 · ค้างเส้นแดงนานเครื่องพัง', price: () => 130 },
  { id: 'gun', role: 'range', tag: 'ระยะไกล · ปุ่ม Q', weapon: true, name: 'ปืนกล', desc: () => 'Q เปิดเป้ายิง 3.5 วิ 8 นัด · W A S D เลื่อนศูนย์ Q ยิง · เป้าชมพู 22 ทอง 40 · ห้ามยิงเพื่อน', price: () => 100 },
  { id: 'bow', role: 'range', tag: 'ระยะไกล · ปุ่ม E', weapon: true, name: 'ธนู', desc: () => 'E ยิง 3 ดอกผ่านช่องโล่ที่หมุนอยู่ 40 · กลางช่อง 60 · เข้าครบ 3 ดอกทะลวงอีก 60', price: () => 110 },
  { id: 'bomb', role: 'range', tag: 'ระยะไกล · ปุ่ม B', weapon: true, name: 'ระเบิด', desc: () => 'B ระเบิด 5 ลูกตกลงมา 3 เลน · กด A S D ตอนถึงแถบปากลับ ลูกละ 32 เป๊ะ 48 · ขัดจังหวะอสูรได้', price: () => 120 },
  { id: 'magic', role: 'magic', tag: 'เวท · ปุ่มเลข', weapon: true, name: 'คัมภีร์เวท', desc: () => 'กดเลขเปิดคัมภีร์ แล้วพิมพ์รหัส 4 หลัก 120 · บางทีรหัสกลับด้านหรือโผล่แป๊บเดียว แรงขึ้น ×1.3', price: () => 90 },
  { id: 'freeze', role: 'magic', tag: 'เวท · ปุ่ม V', weapon: true, name: 'คทาน้ำแข็ง', desc: () => 'V แล้วค้าง A D เลื่อนรับเกล็ดหิมะ หลบลูกไฟ · แช่แข็ง 1–4 วิ เก็บครบโดนแรงขึ้น 45%', price: () => 150 },
  { id: 'combo', role: 'special', tag: 'พิเศษ · ปุ่ม C', weapon: true, name: 'ไพ่คอมโบ', desc: () => 'สลับอาวุธเก็บดาว ครบ 5 ดวงกด C เปิดไพ่ W สูงกว่า S ต่ำกว่า ถูกยิ่งคูณ สูงสุด 600', price: () => 120 },
  { id: 'ult', role: 'special', tag: 'พิเศษ · ปุ่ม R', weapon: true, name: 'ตำราท่าไม้ตาย', desc: () => 'เกจเต็มกด R เล่นจังหวะโน้ต W A S D 8 ตัว · 150–350', price: () => 180 },
  { id: 'punch', role: 'up', tag: 'อัปหมัด', name: 'หมัดเหล็ก', max: 2, desc: (l) => `หมัด ${PUNCH[l]} → ${PUNCH[Math.min(2, l + 1)]}`, price: (l) => [50, 120][l] },
  { id: 'slashUp', role: 'up', tag: 'อัปดาบ', name: 'ลับดาบ', req: 'slash', desc: () => 'ทิศละ 14 · ท่าปิด 62 สายฟ้า 87 ทำเกราะแตก', price: () => 80 },
  { id: 'magicUp', role: 'up', tag: 'อัปเวท', name: 'เวทขั้นสูง', req: 'magic', desc: () => 'ร่ายเวทแรงขึ้นเป็น 160', price: () => 110 },
  { id: 'shieldUp', role: 'up', tag: 'อัปโล่', name: 'โล่สะท้อน', max: 2, desc: (l) => l ? 'โล่ไทเทเนียม: กางได้ 1.4 วิ พักแค่ 0.8 วิ' : 'กันได้สะท้อน 25 · กันเป๊ะสะท้อน 50', price: (l) => [90, 100][l] },
  { id: 'heart', role: 'up', tag: 'อัปพลังใจ', name: 'หัวใจเหล็ก', max: 2, desc: () => 'พลังใจสูงสุด +25 และฟื้นเต็ม', price: (l) => [70, 110][l] },
  { id: 'potion', role: 'use', tag: 'ใช้ทันที', name: 'ยาฟื้นพลังใจ', max: 99, desc: () => 'ฟื้นพลังใจ 40 ทันที', price: () => 30 },
];
export const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'Q', 'W', 'E', 'R', 'T'];
export const SLOTS = 4, EQUIPPABLE = ITEMS.filter((it) => it.weapon).map((it) => it.id);
export const PACE = 1.25; // every boss attacks this much slower than its listed period
export const P_BASE = 100, BEST_KEY = 'deadline-oni-best14';
