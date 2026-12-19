import { rnd } from '../core/util.js';
import { ARROWS } from '../data.js';

// ======================= weapons: each one is its own little game =======================
export const GUN = { ammo: 8, time: 3.5, hit: 22, gold: 40, cd: 3.5 };
export const BOW = { time: 4.5, travel: 0.16, hit: 40, center: 60, bonus: 60, cd: 3, rings: [{ sp: 250, gap: 84 }, { sp: -330, gap: 72 }, { sp: 410, gap: 62 }] };
export const BOMB = { n: 5, fall: 0.9, good: [0.7, 0.97], perfect: [0.8, 0.9], dmg: 32, perfectDmg: 48, self: 3, cd: 5 };
export const FREEZE = { cd: 14, mult: 1.3, perfectMult: 1.45, time: 2.6, fall: 0.95, speed: 2.2, w: 0.17 };
export const COMBO = { stars: 5, base: 200, bust: 80, mults: [1, 1.5, 2, 3] };
export const BEAT = 0.8, BEAT_WIN = 0.1, FEVER = 3;
export const ULT_NOTES = 8, ULT_SPAN = 1.6;
export const STAR_SRC = new Set(['punch', 'slash', 'magic', 'dial', 'gun', 'bow', 'bomb', 'ult']);
const ARROW_KEYS = Object.keys(ARROWS);
export const rndArrow = (not) => { let k; do { k = ARROW_KEYS[Math.floor(rnd(0, 4))]; } while (k === not); return k; };
