// art.js — every picture in the game is drawn here as code: banner scenery,
// geometric creature portraits, card backs and hero emblems. No image files.

import { BANNERS } from './cards.js';

let uid = 0;
const nextId = () => `g${++uid}`;

// Backdrop scenery per banner: sky gradient, a sun/moon disc, layered silhouettes.
function scenery(banner, id) {
  const b = BANNERS[banner];
  const layers = {
    flame: `<path d="M0 78 L22 44 L40 68 L62 30 L84 62 L100 44 L100 100 L0 100Z" fill="${b.deep}" opacity=".55"/>
            <path d="M0 92 L30 64 L55 86 L78 60 L100 82 L100 100 L0 100Z" fill="#2a0f06" opacity=".8"/>`,
    tide: `<path d="M0 70 Q16 60 32 70 T64 70 T100 70 L100 100 L0 100Z" fill="${b.deep}" opacity=".55"/>
           <path d="M0 84 Q16 74 32 84 T64 84 T100 84 L100 100 L0 100Z" fill="#06222f" opacity=".85"/>`,
    grove: `<path d="M6 100 L16 52 L26 100Z M74 100 L86 44 L98 100Z M40 100 L50 62 L60 100Z" fill="${b.deep}" opacity=".6"/>
            <path d="M0 94 Q50 80 100 94 L100 100 L0 100Z" fill="#0a2415" opacity=".85"/>`,
    gale: `<ellipse cx="24" cy="76" rx="26" ry="10" fill="${b.deep}" opacity=".5"/>
           <ellipse cx="76" cy="88" rx="30" ry="11" fill="#1d1238" opacity=".8"/>
           <ellipse cx="58" cy="66" rx="18" ry="7" fill="${b.pale}" opacity=".35"/>`,
  }[banner];
  const motes = Array.from({ length: 14 }, (_, i) => {
    const x = (i * 37 + 11) % 100, y = (i * 23 + 7) % 58, r = 0.7 + (i % 3) * 0.45;
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${b.pale}" opacity="${0.35 + (i % 4) * 0.14}"/>`;
  }).join('');
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${b.colour}"/><stop offset=".62" stop-color="${b.deep}"/><stop offset="1" stop-color="#120d1e"/>
    </linearGradient></defs>
    <rect width="100" height="100" fill="url(#${id})"/>
    <circle cx="76" cy="22" r="11" fill="${b.pale}" opacity=".9"/><circle cx="76" cy="22" r="16" fill="${b.pale}" opacity=".18"/>
    ${motes}${layers}`;
}

// One bold silhouette per creature/spell, drawn in a 100x100 box, banner-pale on deep.
const PORTRAITS = {
  fox: `<path d="M28 78 Q20 52 38 40 L34 18 L48 32 Q58 26 68 32 L82 16 L78 40 Q92 52 84 78 Q56 92 28 78Z" fill="#ffb066"/>
        <path d="M38 44 L30 24 L46 36Z M72 44 L80 22 L64 36Z" fill="#7c2410"/>
        <circle cx="46" cy="56" r="3.4" fill="#241016"/><circle cx="66" cy="56" r="3.4" fill="#241016"/>
        <path d="M50 72 Q56 78 62 72 L56 84Z" fill="#fff3e0"/><path d="M14 88 Q30 70 44 84 Q28 96 14 88Z" fill="#e4572e"/>`,
  wolf: `<path d="M26 88 Q14 50 34 36 L26 8 L48 26 Q62 22 72 30 L90 10 L84 40 Q96 62 86 88 Q54 100 26 88Z" fill="#7e8ea3"/>
         <path d="M34 38 L30 18 L46 32Z M74 38 L84 16 L62 32Z" fill="#3c4a5c"/>
         <path d="M38 60 L56 98 L74 60 Q56 72 38 60Z" fill="#e8eef6"/>
         <circle cx="43" cy="48" r="3.6" fill="#ffb066"/><circle cx="69" cy="48" r="3.6" fill="#ffb066"/>
         <path d="M49 76 h14 l-7 9Z" fill="#101820"/>
         <path d="M40 84 l4 7 M72 84 l-4 7" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>`,
  dragon: `<path d="M18 30 Q44 6 62 26 Q86 10 90 34 Q74 34 70 48 Q88 56 78 78 Q62 64 48 72 Q30 88 20 70 Q34 60 30 44 Q16 44 18 30Z" fill="#ff8a4c"/>
           <path d="M44 66 Q56 52 70 62 Q58 82 44 66Z" fill="#ffd9a8"/>
           <circle cx="62" cy="40" r="3.6" fill="#2a0f06"/><path d="M70 30 L86 18 L78 36Z" fill="#ffd9a8"/>
           <path d="M30 82 Q18 92 8 88 Q20 76 30 82Z" fill="#e4572e"/>`,
  phoenix: `<path d="M50 88 Q38 62 46 44 Q26 52 12 34 Q34 30 44 16 Q46 34 54 40 Q66 24 88 22 Q74 40 62 46 Q70 66 50 88Z" fill="#ffc24c"/>
            <path d="M50 78 Q42 58 50 44 Q60 58 50 78Z" fill="#fff3d6"/>
            <circle cx="50" cy="38" r="4" fill="#7c2410"/><path d="M50 42 l-4 8 h8Z" fill="#e4572e"/>
            <path d="M38 84 Q30 96 20 94 Q32 82 38 84Z M62 84 Q70 96 80 94 Q68 82 62 84Z" fill="#e4572e"/>`,
  turtle: `<ellipse cx="50" cy="62" rx="34" ry="24" fill="#2e8f6e"/>
           <path d="M28 52 Q50 38 72 52 M26 68 Q50 56 74 68 M50 40 L50 84" stroke="#bfe9f5" stroke-width="3" fill="none" opacity=".7"/>
           <circle cx="88" cy="54" r="9" fill="#7fd0a8"/><circle cx="91" cy="51" r="2" fill="#06222f"/>
           <path d="M22 82 l-10 8 M78 82 l10 8" stroke="#7fd0a8" stroke-width="7" stroke-linecap="round"/>`,
  serpent: `<path d="M22 86 Q10 58 34 50 Q60 42 52 26 Q48 14 64 12 Q82 12 80 28 Q78 42 62 40" fill="none" stroke="#39b5c9" stroke-width="13" stroke-linecap="round"/>
            <circle cx="70" cy="24" r="3" fill="#06222f"/><path d="M80 30 l12 4 l-11 5Z" fill="#ff8a7a"/>
            <path d="M30 62 l-12-8 M42 52 l-8-12" stroke="#bfe9f5" stroke-width="4" stroke-linecap="round"/>`,
  kraken: `<path d="M28 58 Q26 22 50 18 Q74 22 72 58 Q60 48 50 58 Q40 48 28 58Z" fill="#7b5cc9"/>
           <path d="M30 58 Q22 80 12 84 M42 60 Q40 84 30 92 M58 60 Q60 84 70 92 M70 58 Q78 80 88 84" fill="none" stroke="#7b5cc9" stroke-width="9" stroke-linecap="round"/>
           <circle cx="41" cy="40" r="4" fill="#ffe9a8"/><circle cx="59" cy="40" r="4" fill="#ffe9a8"/>
           <circle cx="41" cy="40" r="1.8" fill="#1d1238"/><circle cx="59" cy="40" r="1.8" fill="#1d1238"/>`,
  sprite: `<circle cx="50" cy="46" r="17" fill="#dff6ff"/>
           <path d="M34 40 Q12 26 10 8 Q32 14 38 32Z M66 40 Q88 26 90 8 Q68 14 62 32Z" fill="#8fd8ef" opacity=".85"/>
           <path d="M42 62 Q50 86 58 62 Q50 70 42 62Z" fill="#1f7a9e"/>
           <circle cx="44" cy="44" r="2.6" fill="#06222f"/><circle cx="56" cy="44" r="2.6" fill="#06222f"/>
           <path d="M45 53 Q50 57 55 53" stroke="#06222f" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
  bear: `<circle cx="30" cy="28" r="11" fill="#5d7a4a"/><circle cx="70" cy="28" r="11" fill="#5d7a4a"/>
         <circle cx="30" cy="28" r="5" fill="#d3f0c2"/><circle cx="70" cy="28" r="5" fill="#d3f0c2"/>
         <ellipse cx="50" cy="56" rx="30" ry="28" fill="#6f9157"/>
         <ellipse cx="50" cy="66" rx="14" ry="11" fill="#e9dcbc"/>
         <circle cx="40" cy="50" r="3.2" fill="#14240f"/><circle cx="60" cy="50" r="3.2" fill="#14240f"/>
         <ellipse cx="50" cy="62" rx="5" ry="4" fill="#14240f"/>
         <path d="M28 36 Q36 26 46 34 M58 30 Q68 24 74 34" stroke="#3e8e4f" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  stag: `<path d="M38 36 Q18 26 16 4 M38 36 Q28 14 40 2 M62 36 Q82 26 84 4 M62 36 Q72 14 60 2" stroke="#f2e4c8" stroke-width="5.5" fill="none" stroke-linecap="round"/>
         <path d="M24 16 l-10-4 M76 16 l10-4" stroke="#f2e4c8" stroke-width="4.5" stroke-linecap="round"/>
         <path d="M30 92 Q28 52 42 38 Q50 32 58 38 Q72 52 70 92 Q50 100 30 92Z" fill="#a9744f"/>
         <path d="M30 48 L14 40 L26 60Z M70 48 L86 40 L74 60Z" fill="#8a5a38"/>
         <path d="M41 72 Q50 65 59 72 L50 92Z" fill="#f2e4c8"/>
         <circle cx="43" cy="52" r="3.2" fill="#241016"/><circle cx="57" cy="52" r="3.2" fill="#241016"/>
         <ellipse cx="50" cy="67" rx="4.6" ry="3.6" fill="#241016"/>`,
  golem: `<path d="M28 90 L32 44 L44 30 L58 30 L70 44 L74 90Z" fill="#7d8a7a"/>
          <path d="M32 44 L14 62 L24 88 L34 70Z M70 44 L88 62 L78 88 L68 70Z" fill="#5f6d5e"/>
          <rect x="38" y="12" width="26" height="22" rx="5" fill="#93a48d"/>
          <circle cx="45" cy="23" r="3" fill="#ffe9a8"/><circle cx="57" cy="23" r="3" fill="#ffe9a8"/>
          <path d="M38 58 h26 M44 74 h14" stroke="#d3f0c2" stroke-width="4" stroke-linecap="round" opacity=".8"/>`,
  moth: `<path d="M46 44 Q16 18 8 40 Q14 66 44 60Z M54 44 Q84 18 92 40 Q86 66 56 60Z" fill="#a8d98a"/>
         <path d="M46 62 Q24 66 22 86 Q40 88 47 72Z M54 62 Q76 66 78 86 Q60 88 53 72Z" fill="#6fbf73"/>
         <ellipse cx="50" cy="56" rx="7" ry="24" fill="#2c4a2e"/>
         <path d="M46 34 Q36 18 26 16 M54 34 Q64 18 74 16" stroke="#d3f0c2" stroke-width="3.4" fill="none" stroke-linecap="round"/>
         <circle cx="28" cy="44" r="5" fill="#17402a" opacity=".55"/><circle cx="72" cy="44" r="5" fill="#17402a" opacity=".55"/>`,
  owl: `<ellipse cx="50" cy="56" rx="27" ry="32" fill="#8a6fd6"/>
        <path d="M28 34 L22 14 L42 26Z M72 34 L78 14 L58 26Z" fill="#8a6fd6"/>
        <circle cx="40" cy="46" r="10" fill="#f4ecff"/><circle cx="60" cy="46" r="10" fill="#f4ecff"/>
        <circle cx="40" cy="46" r="4.4" fill="#1d1238"/><circle cx="60" cy="46" r="4.4" fill="#1d1238"/>
        <path d="M45 58 h10 l-5 7Z" fill="#ffc24c"/>
        <path d="M36 76 Q50 68 64 76 M38 84 Q50 77 62 84" stroke="#e2d4ff" stroke-width="3.4" fill="none" stroke-linecap="round"/>`,
  lancer: `<path d="M50 14 L62 40 L58 88 L42 88 L38 40Z" fill="#c9b8f2"/>
           <path d="M62 40 L92 22 L66 52Z M38 40 L8 26 L36 54Z" fill="#7b5cc9"/>
           <circle cx="50" cy="30" r="8" fill="#f4ecff"/>
           <path d="M66 84 L88 10" stroke="#ffe9a8" stroke-width="5" stroke-linecap="round"/>
           <path d="M88 10 l-2 14 l-10-8Z" fill="#ffe9a8"/>`,
  boar: `<ellipse cx="50" cy="60" rx="33" ry="25" fill="#b8a6d9"/>
         <path d="M26 48 Q40 30 58 38 Q44 44 40 54Z" fill="#7b5cc9"/>
         <ellipse cx="80" cy="62" rx="12" ry="10" fill="#d9c8f5"/>
         <circle cx="77" cy="62" r="2.2" fill="#38225e"/><circle cx="84" cy="62" r="2.2" fill="#38225e"/>
         <path d="M70 74 Q80 84 90 76" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>
         <circle cx="58" cy="52" r="3.4" fill="#1d1238"/>
         <path d="M34 84 v8 M62 84 v8" stroke="#7b5cc9" stroke-width="7" stroke-linecap="round"/>`,
  warden: `<path d="M50 6 L76 24 L71 80 Q50 96 29 80 L24 24Z" fill="#4a3580"/>
           <path d="M50 16 L65 29 L62 74 Q50 84 38 74 L35 29Z" fill="#6a4fae"/>
           <path d="M36 38 Q50 26 64 38 L60 60 Q50 68 40 60Z" fill="#f4ecff"/>
           <circle cx="45" cy="44" r="2.8" fill="#1d1238"/><circle cx="55" cy="44" r="2.8" fill="#1d1238"/>
           <path d="M44 57 q6 4 12 0" stroke="#7b2d4e" stroke-width="3" fill="none" stroke-linecap="round"/>
           <path d="M50 6 l5 12 h-10Z" fill="#ffc24c"/>
           <path d="M38 74 h24" stroke="#ffe9a8" stroke-width="4" stroke-linecap="round"/>`,
  bolt: `<path d="M58 4 L24 56 L46 56 L36 96 L78 40 L54 40Z" fill="#ffd24c" stroke="#e4572e" stroke-width="3" stroke-linejoin="round"/>`,
  rally: `<path d="M30 92 L30 10" stroke="#e9dcbc" stroke-width="6" stroke-linecap="round"/>
          <path d="M30 12 Q56 2 82 14 Q58 26 30 34Z" fill="#e4572e"/>
          <path d="M30 40 Q52 32 72 42 Q50 52 30 56Z" fill="#ffc24c"/>
          <circle cx="30" cy="8" r="6" fill="#ffd24c"/>`,
  dawn: `<circle cx="50" cy="58" r="20" fill="#ffd24c"/>
         <path d="M50 22 v-12 M24 34 l-9-9 M76 34 l9-9 M14 58 h-10 M86 58 h10" stroke="#ffd24c" stroke-width="6" stroke-linecap="round"/>
         <path d="M0 84 Q25 72 50 84 T100 84 L100 100 L0 100Z" fill="#17402a"/>`,
  insight: `<path d="M14 50 Q50 14 86 50 Q50 86 14 50Z" fill="#dff6ff"/>
            <circle cx="50" cy="50" r="15" fill="#1f7a9e"/><circle cx="50" cy="50" r="7" fill="#06222f"/>
            <circle cx="55" cy="44" r="3" fill="#fff"/>`,
  tempest: `<path d="M50 92 Q34 70 44 52 Q26 56 22 38 Q44 40 50 24 Q58 42 78 38 Q72 58 58 54 Q68 74 50 92Z" fill="#c9b8f2"/>
            <path d="M16 78 Q34 68 50 78 T88 78" stroke="#e2d4ff" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  unmaking: `<circle cx="50" cy="50" r="30" fill="none" stroke="#e2d4ff" stroke-width="7"/>
             <path d="M28 72 L72 28" stroke="#ff8a7a" stroke-width="9" stroke-linecap="round"/>
             <path d="M50 8 v14 M50 78 v14 M8 50 h14 M78 50 h14" stroke="#e2d4ff" stroke-width="5" stroke-linecap="round"/>`,
};

export function cardArt(card) {
  const id = nextId();
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${scenery(card.banner, id)}${PORTRAITS[card.art] || PORTRAITS.sprite}</svg>`;
}

export function cardBack() {
  const id = nextId();
  const rays = Array.from({ length: 12 }, (_, i) => {
    const a = (i * Math.PI) / 6;
    return `<line x1="50" y1="50" x2="${50 + 44 * Math.cos(a)}" y2="${50 + 44 * Math.sin(a)}" stroke="#c9a24c" stroke-width="1.6" opacity=".5"/>`;
  }).join('');
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><radialGradient id="${id}"><stop offset="0" stop-color="#3b2a63"/><stop offset="1" stop-color="#150e2a"/></radialGradient></defs>
    <rect width="100" height="100" fill="url(#${id})"/>${rays}
    <circle cx="50" cy="50" r="21" fill="none" stroke="#e8c97a" stroke-width="2.6"/>
    <path d="M50 32 L58 50 L50 68 L42 50Z" fill="#e4572e"/>
    <path d="M32 50 L50 42 L68 50 L50 58Z" fill="#1f7a9e" opacity=".9"/>
    <circle cx="50" cy="50" r="4.5" fill="#ffe9a8"/></svg>`;
}

export function heroEmblem(side) {
  // The player bears all four banners; the Keeper is a masked gatekeeper.
  if (side === 'player') {
    return `<svg viewBox="0 0 100 100" aria-hidden="true">
      <path d="M50 6 L86 24 L80 68 Q50 94 20 68 L14 24Z" fill="#2a1e4a" stroke="#e8c97a" stroke-width="3"/>
      <path d="M50 16 L50 80 M20 44 L80 44" stroke="#e8c97a" stroke-width="2" opacity=".7"/>
      <path d="M35 24 L43 38 L27 38Z" fill="#e4572e"/><path d="M58 30 q7-6 14 0 q-7 6-14 0Z" fill="#39b5c9"/>
      <path d="M35 54 q-8 10 0 18 q8-8 0-18Z" fill="#3e8e4f"/><circle cx="65" cy="62" r="8" fill="none" stroke="#b79ced" stroke-width="4"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 100 100" aria-hidden="true">
    <path d="M50 6 L86 24 L80 68 Q50 94 20 68 L14 24Z" fill="#1c1428" stroke="#9b7ed9" stroke-width="3"/>
    <path d="M30 34 Q50 18 70 34 L66 62 Q50 76 34 62Z" fill="#e8e2f5"/>
    <path d="M38 44 q6-5 12 0 M52 44 q6-5 12 0" stroke="#241733" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M42 64 q8 5 16 0" stroke="#7b2d4e" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M50 12 l4 10 h-8Z" fill="#ffc24c"/>
  </svg>`;
}
