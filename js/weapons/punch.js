import { el } from '../dom.js';
import { S } from '../state.js';
import { BEAT, BEAT_WIN } from './common.js';

// ---- punch: mash it, or hit the beat ----
export function onBeat() { const ph = (S.beatT % BEAT) / BEAT; return Math.min(ph, 1 - ph) * BEAT <= BEAT_WIN; }
export function paintBeat() {
  const ph = (S.beatT % BEAT) / BEAT;
  el.beatRing.style.transform = `scale(${(1 + 0.55 * (1 - ph)).toFixed(3)})`;
  el.beatRing.classList.toggle('now', S.mode === 'fight' && onBeat());
  el.punchCard.classList.toggle('fever', S.feverT > 0);
  el.beatInfo.textContent = S.feverT > 0 ? `ฟีเวอร์! หมัด ×2 · ${S.feverT.toFixed(1)} วิ` : `จังหวะ ${S.beatN}/4 · ต่อยตอนวงหุบ`;
}
