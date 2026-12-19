// player settings, kept between visits
export const SET_KEY = 'deadline-oni-set1';
export const SET = Object.assign({ fx: 'full', shake: '1', flash: 'on', music: '0.5', sfx: '1', touch: 'auto' },
  (() => { try { return JSON.parse(localStorage.getItem(SET_KEY)) || {}; } catch { return {}; } })());
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
export let calmMotion = REDUCED || SET.fx === 'off';
export const fxLite = () => calmMotion || SET.fx === 'lite';
export const updateMotion = () => { calmMotion = REDUCED || SET.fx === 'off'; };
