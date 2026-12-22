// Flat Islamic illustrations for the motion videos, drawn as SVG (viewBox -100 -100 200 200).
// Frosted glass (translucent white with soft colour tints and bright edges); each one is used in the "explain" scene by its name (motion/days.json).
const G = 'url(#gGold)', C = 'url(#gGlass)', D = 'rgba(255,255,255,.95)', S = 'stroke="rgba(255,255,255,.95)" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"';
const stops = (a, b, o1, o2) => `<stop offset="0" stop-color="${a}" stop-opacity="${o1}"/><stop offset="1" stop-color="${b}" stop-opacity="${o2}"/>`;
const lg = (id, a, b, o1 = .75, o2 = .25) => `<linearGradient id="${id}" x1="0" y1="0" x2=".35" y2="1">${stops(a, b, o1, o2)}</linearGradient>`;
const DEFS = `<defs>${lg('gGlass', '#ffffff', '#ffffff', .55, .14)}${lg('gGold', '#fff6d6', '#ffd36b', .8, .3)}
  ${lg('gWater', '#e9fbff', '#7fd6f5', .75, .3)}${lg('gGreen', '#eafff0', '#7ddc95', .75, .3)}${lg('gRose', '#fff0f3', '#ff9aae', .78, .32)}
  ${lg('gDate', '#ffe9d6', '#c9895a', .7, .35)}</defs>`;
const star8 = (r1, r2, fill = G) => { const p = []; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? r2 : r1; p.push(`${(Math.sin(a) * r).toFixed(1)},${(-Math.cos(a) * r).toFixed(1)}`); } return `<polygon points="${p.join(' ')}" fill="${fill}" ${S}/>`; };
window.ART = {
  // charity: an open hand with a coin falling into another hand
  give: `<g ${S}><path d="M-80 40 Q-40 20 -10 30 L30 30 Q44 30 44 42 Q44 52 30 52 L-6 52 L40 54 Q70 50 84 30 L92 44 Q70 80 30 82 L-80 82 Z" fill="${C}"/>
    <g class="a-drop"><circle cx="10" cy="-30" r="24" fill="${G}"/><circle cx="10" cy="-30" r="14" fill="none"/></g>
    <path d="M10 -66 V-80 M-10 -58 L-20 -70 M30 -58 L40 -70" fill="none" stroke="rgba(255,226,150,.9)" stroke-width="5"/></g>`,
  // blessing: a sprout growing out of a coin, with sparkles
  sprout: `<g ${S}><ellipse cx="0" cy="62" rx="62" ry="18" fill="${G}"/><path d="M0 60 V-10" fill="none" stroke="rgba(200,255,215,.95)" stroke-width="7"/>
    <g class="a-grow"><path d="M0 0 Q-60 -10 -66 -60 Q-14 -56 0 0 Z" fill="url(#gGreen)"/><path d="M0 -14 Q50 -30 60 -76 Q6 -70 0 -14 Z" fill="url(#gGreen)"/></g>
    <path class="a-twinkle" d="M58 10 l6 -14 l6 14 l14 6 l-14 6 l-6 14 l-6 -14 l-14 -6 Z" fill="rgba(255,250,225,.95)"/></g>`,
  scale: `<g ${S}><path d="M-6 -66 H6 V70 H-6 Z" fill="${G}"/><path d="M-46 70 H46 L38 84 H-38 Z" fill="${G}"/><circle cx="0" cy="-70" r="10" fill="${G}"/>
    <g class="a-tilt"><rect x="-84" y="-58" width="168" height="10" rx="5" fill="${G}"/>
      <path d="M-76 -53 L-102 6 M-76 -53 L-50 6" fill="none"/><path d="M-108 6 Q-76 38 -44 6 Z" fill="${C}"/>
      <path d="M76 -53 L50 6 M76 -53 L102 6" fill="none"/><path d="M44 6 Q76 38 108 6 Z" fill="${C}"/><circle cx="76" cy="0" r="11" fill="rgba(200,255,215,.95)"/></g></g>`,
  heart: `<g class="a-beat"><path d="M0 74 C-98 12 -90 -60 -40 -64 C-18 -66 -5 -52 0 -40 C5 -52 18 -66 40 -64 C90 -60 98 12 0 74 Z" fill="url(#gRose)" ${S}/>
    <path d="M-52 -32 Q-58 -52 -36 -52" fill="none" stroke="rgba(255,255,255,.95)" stroke-width="8" stroke-linecap="round" opacity=".8"/></g>`,
  // two hands raised in dua
  dua: `<g ${S} fill="${C}"><path d="M-8 80 L-8 10 Q-10 -30 -22 -60 Q-26 -74 -38 -70 Q-48 -66 -44 -52 L-36 -20 L-60 -54 Q-68 -64 -78 -58 Q-86 -52 -80 -42 L-50 6 Q-60 40 -56 80 Z"/>
    <path d="M8 80 L8 10 Q10 -30 22 -60 Q26 -74 38 -70 Q48 -66 44 -52 L36 -20 L60 -54 Q68 -64 78 -58 Q86 -52 80 -42 L50 6 Q60 40 56 80 Z"/></g>
    <g class="a-twinkle" fill="rgba(255,250,225,.95)"><circle cx="0" cy="-86" r="7"/><circle cx="-24" cy="-96" r="4"/><circle cx="24" cy="-96" r="4"/></g>`,
  mosque: `<g ${S} fill="${G}"><rect x="-70" y="10" width="140" height="70"/><path d="M-50 12 Q0 -90 50 12 Z"/><path d="M0 -62 V-84" fill="none"/>
    <path d="M8 -92 a10 10 0 1 1 -2 -14 a8 8 0 1 0 2 14 Z" fill="rgba(255,250,225,.95)"/><rect x="-96" y="-40" width="18" height="120"/><path d="M-100 -40 L-87 -70 L-74 -40 Z"/>
    <rect x="78" y="-40" width="18" height="120"/><path d="M74 -40 L87 -70 L100 -40 Z"/><path d="M-12 80 V48 Q0 34 12 48 V80 Z" fill="${D}"/></g>`,
  crescent: `<g class="a-glow"><path d="M30 -78 A80 80 0 1 0 30 78 A62 62 0 1 1 30 -78 Z" fill="${G}" ${S}/>
    <path class="a-twinkle" d="M56 -16 l8 -20 l8 20 l20 8 l-20 8 l-8 20 l-8 -20 l-20 -8 Z" fill="rgba(255,250,225,.95)" ${S}/></g>`,
  lantern: `<g class="a-swing"><path d="M0 -100 V-70" stroke="${D}" stroke-width="4"/><g ${S}><path d="M-22 -70 H22 L30 -52 H-30 Z" fill="${G}"/>
    <path d="M-30 -52 Q-50 10 -26 68 H26 Q50 10 30 -52 Z" fill="url(#gGlass)"/><path d="M0 -52 V68 M-16 -50 Q-26 10 -14 68 M16 -50 Q26 10 14 68" fill="none"/>
    <path d="M-26 68 H26 L16 88 H-16 Z" fill="${G}"/></g><circle class="a-glow" cx="0" cy="8" r="16" fill="rgba(255,248,215,.9)"/></g>`,
  drop: `<g class="a-drip"><path d="M0 -84 C30 -36 60 -4 60 28 A60 60 0 0 1 -60 28 C-60 -4 -30 -36 0 -84 Z" fill="url(#gWater)" stroke="rgba(255,255,255,.95)" stroke-width="4"/>
    <path d="M-30 20 Q-32 44 -12 54" fill="none" stroke="rgba(255,255,255,.95)" stroke-width="8" stroke-linecap="round" opacity=".85"/></g>`,
  people: `<g ${S}><circle cx="-46" cy="-30" r="22" fill="${C}"/><path d="M-84 60 Q-84 0 -46 0 Q-8 0 -8 60 Z" fill="${G}"/>
    <circle cx="46" cy="-30" r="22" fill="${C}"/><path d="M8 60 Q8 0 46 0 Q84 0 84 60 Z" fill="${G}"/>
    <path class="a-beat" d="M0 -24 C-18 -40 -26 -60 -12 -66 C-6 -68 -2 -64 0 -60 C2 -64 6 -68 12 -66 C26 -60 18 -40 0 -24 Z" fill="url(#gRose)"/></g>`,
  share: `<g ${S}><circle cx="-56" cy="0" r="26" fill="${G}"/><circle cx="56" cy="-56" r="22" fill="${C}"/><circle cx="56" cy="56" r="22" fill="${C}"/>
    <path d="M-34 -12 L36 -48 M-34 12 L36 48" fill="none" stroke-width="6"/><g class="a-twinkle"><circle cx="56" cy="-56" r="8" fill="rgba(255,226,150,.9)"/><circle cx="56" cy="56" r="8" fill="rgba(255,226,150,.9)"/></g></g>`,
  book: `<g ${S}><path d="M0 -50 Q-40 -70 -86 -56 V62 Q-40 48 0 68 Z" fill="${C}"/><path d="M0 -50 Q40 -70 86 -56 V62 Q40 48 0 68 Z" fill="${C}"/>
    <path d="M-70 -30 Q-40 -40 -16 -30 M-70 -6 Q-40 -16 -16 -6 M-70 18 Q-40 8 -16 18 M16 -30 Q40 -40 70 -30 M16 -6 Q40 -16 70 -6 M16 18 Q40 8 70 18" fill="none" stroke-width="3" opacity=".6"/>
    <path d="M-92 -60 V70 Q-40 54 0 76 Q40 54 92 70 V-60" fill="none" stroke="${D}" stroke-width="5"/></g><g class="a-twinkle">${star8(14, 9)}</g>`,
  // half a date (the hadith: "even half a date")
  dates: `<g ${S}><g transform="rotate(-20 -30 0)"><ellipse cx="-30" cy="0" rx="36" ry="58" fill="url(#gDate)"/><path d="M-48 -30 Q-42 0 -48 30" fill="none" stroke="rgba(255,255,255,.8)" stroke-width="4"/></g>
    <g class="a-split" transform="rotate(16 44 10)"><path d="M44 -48 A36 58 0 0 1 44 68 Z" fill="url(#gDate)"/><path d="M44 -48 V68" stroke="rgba(255,240,220,.85)" stroke-width="10"/></g></g>`,
  speech: `<g ${S}><path d="M-84 -60 H84 Q96 -60 96 -48 V28 Q96 40 84 40 H-10 L-46 72 L-40 40 H-84 Q-96 40 -96 28 V-48 Q-96 -60 -84 -60 Z" fill="${C}"/>
    <path class="a-beat" d="M0 18 C-26 -2 -34 -26 -16 -34 C-8 -36 -3 -31 0 -26 C3 -31 8 -36 16 -34 C34 -26 26 -2 0 18 Z" fill="url(#gRose)"/></g>`,
  shield: `<g ${S}><path d="M0 -86 L72 -58 V0 Q72 56 0 88 Q-72 56 -72 0 V-58 Z" fill="${G}"/><path d="M0 -60 L48 -42 V0 Q48 38 0 62 Q-48 38 -48 0 V-42 Z" fill="${C}"/>
    <path class="a-twinkle" d="M-22 4 L-6 22 L26 -16" fill="none" stroke="rgba(200,255,215,.95)" stroke-width="10"/></g>`,
  calm: `<g ${S}><circle cx="0" cy="0" r="74" fill="url(#gWater)"/><path d="M-74 10 Q-36 -10 0 10 T74 10 V20 A74 74 0 0 1 -74 20 Z" fill="rgba(220,248,255,.35)" stroke="none"/>
    <path class="a-grow" d="M0 40 Q-40 0 0 -50 Q40 0 0 40 Z" fill="url(#gGreen)"/><path d="M0 40 V-30" fill="none" stroke="rgba(200,255,215,.95)" stroke-width="4"/></g>`,
  star: `<g class="a-spin">${star8(84, 64)}${star8(54, 41, 'url(#gGlass)')}</g><circle r="18" fill="rgba(255,226,150,.9)" ${S}/>`,
};
window.ART_DEFS = DEFS;
// little animations per element class, driven by the time since the drawing appeared (lt) and overall time (t)
window.animateArt = (root, lt, t) => {
  const q = (c, f) => root.querySelectorAll('.' + c).forEach(f);
  q('a-drop', e => e.setAttribute('transform', `translate(0 ${Math.min(1, Math.max(0, lt / 1.1)) * 58 - 0})`));
  q('a-grow', e => { const k = Math.min(1, Math.max(0, lt / 1.2)); e.setAttribute('transform', `translate(0 ${(1 - k) * 50}) scale(${0.3 + 0.7 * k})`); });
  q('a-twinkle', e => e.setAttribute('opacity', (0.5 + 0.5 * Math.sin(t * 4)).toFixed(2)));
  q('a-tilt', e => e.setAttribute('transform', `rotate(${12 * Math.min(1, lt / 1.2)} 0 -53)`));
  q('a-beat', e => e.setAttribute('transform', `scale(${1 + 0.07 * Math.max(0, Math.sin(t * 5.5))})`));
  q('a-glow', e => e.setAttribute('opacity', (0.8 + 0.2 * Math.sin(t * 2.5)).toFixed(2)));
  q('a-swing', e => e.setAttribute('transform', `rotate(${Math.sin(t * 1.6) * 7} 0 -100)`));
  q('a-drip', e => e.setAttribute('transform', `translate(0 ${Math.sin(t * 2) * 6})`));
  q('a-split', e => e.setAttribute('transform', `rotate(16 44 10) translate(${Math.min(1, lt / 1) * 14} 0)`));
  q('a-spin', e => e.setAttribute('transform', `rotate(${t * 20})`));
};
