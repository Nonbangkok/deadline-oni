const fx = window.SakugaFX;
export const { Spring, at, rnd, burst, puff, shards, slash, lines, ticks, kira, sfx, impactFlash, yutaponCubes,
  focusLines, kutsunaBolt, animeBolt, inkBurst, groundSlamSmoke, starNova, zSlash, auraSwirl, suctionLines, impactRays,
  ring, pebble, windSpear, windRibbon, capeVortex, afterimageDash, ignitionFlare, mechaExhaust, seamSlash, dryBrushFangs, smokePlume, brakeDust, splashCrown } = fx;
export const $ = (s) => document.querySelector(s);
export const later = (ms, f) => setTimeout(f, ms);
export const mkEl = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };
