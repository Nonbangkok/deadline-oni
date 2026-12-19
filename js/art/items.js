// ======================= item art =======================
// hand-drawn stickers in the same ink-and-pastel look as the boss
const IC = { ink: '#1d1a4a', pri: '#8f8df7', acc: '#ff5fa8', soft: '#b8b3ff', pale: '#efeeff', sun: '#ffd84d', ice: '#8fe3ff' };
const spark = (x, y, r, c = IC.sun) => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="${c}" stroke-width="2"/>`;
const burstPts = (cx, cy, r1, r2, n) => Array.from({ length: n * 2 }, (_, i) => { const r = i % 2 ? r2 : r1, a = Math.PI * i / n - Math.PI / 2; return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`; }).join(' ');
const ICON_ART = {
  slash: `<path d="M4 22Q30 -4 62 20Q32 8 4 22Z" fill="${IC.acc}" stroke="none"/>
    <path d="M46 6H58V18L27 49L15 37Z" fill="#fff"/><path d="M53 11L24 40" stroke="${IC.soft}" stroke-width="3"/>
    <path d="M10 33L31 54" stroke-width="9"/><path d="M10 33L31 54" stroke="${IC.acc}" stroke-width="3.5"/>
    <path d="M18 46L8 56" stroke-width="9"/><path d="M18 46L8 56" stroke="${IC.pri}" stroke-width="3.5"/>
    <circle cx="6" cy="58" r="4" fill="${IC.acc}"/>${spark(57, 31, 6)}`,
  magic: `<circle cx="32" cy="15" r="11" fill="${IC.acc}"/><path d="M32 7L35 13L41 13L36 17L38 23L32 19L26 23L28 17L23 13L29 13Z" fill="#fff" stroke-width="2"/>
    <path d="M6 32Q19 26 32 32Q45 26 58 32V58Q45 52 32 58Q19 52 6 58Z" fill="#fff"/><path d="M32 32V58"/>
    <path d="M12 38Q19 35 26 38M12 45Q19 42 26 45M38 38Q45 35 52 38M38 45Q45 42 52 45" stroke="${IC.soft}" stroke-width="3"/>
    ${spark(9, 13, 5)}${spark(55, 18, 6, IC.pri)}`,
  gun: `<path d="M2 18H16M4 26H14" stroke="${IC.soft}" stroke-width="3"/>
    <path d="M14 24H40V42H14Z" fill="${IC.pri}"/><path d="M40 26H55V40H40Z" fill="#fff"/><path d="M40 31H55M40 35H55" stroke-width="2.5"/>
    <path d="M20 42L15 57H26L30 42" fill="${IC.pri}"/><path d="M22 24V18H34V24" fill="${IC.soft}"/>
    <circle cx="24" cy="33" r="3.5" fill="${IC.acc}" stroke-width="2.5"/>
    <polygon points="${burstPts(57, 33, 9, 4, 6)}" fill="${IC.sun}" stroke-width="2.5"/>`,
  bow: `<path d="M22 5Q58 32 22 59" stroke-width="9"/><path d="M22 5Q58 32 22 59" stroke="${IC.pri}" stroke-width="4"/>
    <path d="M21 6V58" stroke-width="2"/><path d="M6 32H52"/><path d="M48 24L61 32L48 40Z" fill="${IC.acc}"/>
    <path d="M11 32L3 23L15 27Z" fill="${IC.acc}" stroke-width="2.5"/><path d="M11 32L3 41L15 37Z" fill="${IC.acc}" stroke-width="2.5"/>
    ${spark(52, 10, 6)}`,
  bomb: `<circle cx="28" cy="38" r="19" fill="${IC.ink}"/><path d="M17 33Q19 25 27 23" stroke="#fff" stroke-width="3.5"/>
    <path d="M34 19L42 12L49 20L41 27Z" fill="${IC.pri}"/><path d="M45 16Q48 6 56 9" stroke-width="3"/>
    <polygon points="${burstPts(57, 8, 8, 3.5, 5)}" fill="${IC.sun}" stroke-width="2"/>
    <circle cx="20" cy="44" r="2.5" fill="${IC.acc}" stroke="none"/>${spark(8, 16, 5, IC.acc)}`,
  dial: `<path d="M2 50Q4 38 12 34Q11 44 16 46Q12 40 20 32Q22 46 14 54Z" fill="${IC.acc}" stroke-width="2.5"/>
    <circle cx="36" cy="34" r="23" fill="#fff"/><path d="M50 18A21 21 0 0 1 57 36" stroke="${IC.acc}" stroke-width="6"/>
    <path d="M18 40L21 39M20 26L23 28M30 16L31 19M43 16L42 19" stroke-width="3"/>
    <path d="M36 34L52 20" stroke="${IC.acc}" stroke-width="5"/><path d="M36 34L52 20" stroke-width="1.5"/>
    <circle cx="36" cy="34" r="5" fill="${IC.ink}"/><path d="M26 49H46" stroke="${IC.soft}" stroke-width="4"/>`,
  freeze: `<path d="M13 60L37 26" stroke-width="8"/><path d="M13 60L37 26" stroke="${IC.soft}" stroke-width="3.5"/>
    <ellipse cx="42" cy="18" rx="19" ry="6" stroke="${IC.pri}" stroke-width="3" transform="rotate(-20 42 18)"/>
    <path d="M42 2L53 16L42 31L31 16Z" fill="${IC.ice}"/><path d="M42 2V31M31 16H53" stroke-width="2"/><path d="M37 9L40 6" stroke="#fff" stroke-width="3"/>
    <path d="M10 18V30M4 24H16M6 20L14 28M14 20L6 28" stroke="${IC.ice}" stroke-width="2.5"/>${spark(56, 40, 6, IC.ice)}`,
  combo: `<g transform="rotate(-16 24 36)"><rect x="8" y="14" width="30" height="42" rx="5" fill="${IC.pri}"/><path d="M14 20H32V50H14Z" stroke="#fff" stroke-width="2"/></g>
    <g transform="rotate(12 40 34)"><rect x="26" y="12" width="30" height="42" rx="5" fill="#fff"/>
    <path d="M41 22L44 30L52 30L46 35L48 43L41 38L34 43L36 35L30 30L38 30Z" fill="${IC.acc}" stroke-width="2.5"/></g>
    ${spark(8, 8, 6)}${spark(58, 58, 5, IC.acc)}`,
  ult: `<polygon points="${burstPts(32, 32, 30, 18, 10)}" fill="${IC.acc}" stroke="none"/>
    <path d="M14 18H50V46H14Z" fill="#fff"/><path d="M8 14H14V50H8Z" fill="${IC.pri}"/><path d="M50 14H56V50H50Z" fill="${IC.pri}"/>
    <path d="M35 21L25 34H33L29 44L40 30H32Z" fill="${IC.sun}" stroke-width="2.5"/>`,
  punch: `<path d="M50 18L60 12M52 30H62M50 42L60 48" stroke="${IC.acc}" stroke-width="3.5"/>
    <path d="M10 24Q10 15 19 15H41Q50 15 50 24V42Q50 54 38 54H22Q10 54 10 42Z" fill="${IC.soft}"/>
    <path d="M21 15V29M30 15V29M39 15V29" stroke-width="3"/><path d="M10 33H27Q32 33 32 38Q32 42 27 42H18" fill="#fff"/>
    <path d="M17 20Q17 18 19 18" stroke="#fff" stroke-width="3"/><circle cx="42" cy="46" r="2" fill="${IC.ink}" stroke="none"/><circle cx="20" cy="48" r="2" fill="${IC.ink}" stroke="none"/>`,
  slashUp: `<path d="M6 46L42 34L58 46L22 58Z" fill="${IC.pri}"/><path d="M6 46L22 58" stroke-width="3"/>
    <path d="M40 4H52V16L27 41L17 31Z" fill="#fff"/><path d="M47 9L24 32" stroke="${IC.soft}" stroke-width="3"/>
    <path d="M13 27L27 41" stroke-width="7"/>${spark(34, 44, 6)}${spark(46, 40, 4, IC.acc)}
    <circle cx="12" cy="12" r="9" fill="${IC.acc}"/><path d="M12 17V8M8 11L12 7L16 11" stroke="#fff" stroke-width="3"/>`,
  magicUp: `<path d="M18 60L22 48H42L46 60Z" fill="${IC.pri}"/><circle cx="32" cy="30" r="19" fill="${IC.soft}"/>
    <path d="M24 30Q24 22 32 22Q40 22 40 30Q40 36 34 36Q29 36 29 31" stroke="${IC.acc}" stroke-width="4"/>
    <path d="M22 20Q25 15 30 14" stroke="#fff" stroke-width="3.5"/>
    <circle cx="52" cy="12" r="9" fill="${IC.acc}"/><path d="M52 17V8M48 11L52 7L56 11" stroke="#fff" stroke-width="3"/>${spark(8, 12, 5)}`,
  shieldUp: `<path d="M2 8L16 20" stroke="${IC.soft}" stroke-width="4"/><path d="M48 20L60 6" stroke="${IC.acc}" stroke-width="4"/><path d="M53 5H61V13" stroke="${IC.acc}" stroke-width="4"/>
    <path d="M32 6L54 14V30Q54 48 32 58Q10 48 10 30V14Z" fill="${IC.pri}"/><path d="M32 14L46 19V30Q46 43 32 50Z" fill="#fff"/>
    <path d="M32 14L18 19V30Q18 43 32 50" fill="${IC.soft}" stroke="none"/>${spark(32, 31, 8, IC.acc)}`,
  heart: `<path d="M32 57C8 41 5 27 11 18C17 10 28 11 32 20C36 11 47 10 53 18C59 27 56 41 32 57Z" fill="${IC.acc}"/>
    <path d="M8 30H56" stroke-width="7"/><path d="M8 30H56" stroke="${IC.soft}" stroke-width="2.5"/>
    <circle cx="20" cy="30" r="1.8" fill="${IC.ink}" stroke="none"/><circle cx="44" cy="30" r="1.8" fill="${IC.ink}" stroke="none"/>
    <path d="M16 20Q19 16 24 17" stroke="#fff" stroke-width="3.5"/>${spark(56, 8, 6)}`,
  potion: `<path d="M24 3H40V10H24Z" fill="${IC.pri}"/>
    <path d="M26 10H38V22Q52 28 52 42Q52 58 32 58Q12 58 12 42Q12 28 26 22Z" fill="#fff"/>
    <path d="M15 40Q23 35 32 40Q41 45 49 40Q49 55 32 55Q15 55 15 40Z" fill="${IC.acc}" stroke="none"/>
    <path d="M26 10H38V22Q52 28 52 42Q52 58 32 58Q12 58 12 42Q12 28 26 22Z"/>
    <circle cx="26" cy="46" r="3" fill="#fff" stroke="none"/><circle cx="36" cy="49" r="2" fill="#fff" stroke="none"/><path d="M19 31Q21 27 25 26" stroke="${IC.soft}" stroke-width="3"/>
    ${spark(54, 14, 6)}`,
};
export const icon = (id, cls = 'icon') => ICON_ART[id] ? `<svg class="${cls}" viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="${IC.ink}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">${ICON_ART[id]}</svg>` : '';
// a sticker on every move card
document.querySelectorAll('.card[data-move]').forEach((c) => c.insertAdjacentHTML('beforeend', icon(c.dataset.move, 'icon cicon')));
