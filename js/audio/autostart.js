import { SFX } from './sfx.js';
import { S } from '../state.js';

// ======================= music starts with your first key or tap =======================
const autoMusic = () => { if (!SFX.musicOn && S.mode !== 'won') SFX.musicPlay(S.mode === 'fight' ? 'fight' : 'menu', S.stage || 0, S.phase || 1); };
addEventListener('pointerdown', autoMusic); addEventListener('keydown', autoMusic);
