/* Mekan resimleri: duz zemin ustunde tek nesne. Ayni mekan hep ayni resmi alir.
   Baskasinin fotografi kullanilmaz. */
const KINDS = { "☕": "coffee", "📖": "books", "📚": "books", "🍽️": "food", "🍽": "food", "🌿": "garden", "🎵": "music", "🧇": "sweet", "🥐": "sweet", "🎓": "campus", "🔧": "workshop" };
/** Veritabaninda tur, eski "emoji" alaninda durur; ekranda emoji gosterilmez. */
export const kindOf = (c) => KINDS[c.emoji] || "coffee";
export const KIND_ICON = { coffee: "coffee", books: "book-open", food: "utensils", garden: "leaf", music: "music", sweet: "cake-slice", campus: "graduation-cap", workshop: "wrench" };
export const KIND_VALUE = { coffee: "☕", books: "📖", food: "🍽️", garden: "🌿", music: "🎵", sweet: "🧇", campus: "🎓", workshop: "🔧" };

const hash = (s) => [...s].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261);
// zemin, nesne, koyu ayrinti
const PAL = [["#DCE5E0", "#FFFFFF", "#33594B"], ["#F0E2D0", "#FFFFFF", "#7A4A2B"], ["#DDE3EC", "#FFFFFF", "#3D5273"],
    ["#33594B", "#F4F1EA", "#C9A227"], ["#6F3F22", "#F7EFE4", "#D9A074"], ["#EBDAD5", "#FFFFFF", "#8C4438"]];
const THING = {
    mug: (a, b) => `<path d="M43 29h4a6 6 0 0 1 0 12h-4" fill="none" stroke="${a}" stroke-width="4"/><path d="M18 24h27v17a8 8 0 0 1-8 8H26a8 8 0 0 1-8-8z" fill="${a}"/><path d="M18 24h27v5H18z" fill="${b}"/>`,
    top: (a, b) => `<path d="m45 21 6-6" stroke="${a}" stroke-width="6" stroke-linecap="round"/><circle cx="32" cy="33" r="18" fill="${a}"/><circle cx="32" cy="33" r="13.5" fill="${b}"/><path d="M32 42c-7-4-9-8-9-11a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1c0 3-2 7-9 11z" fill="${a}"/>`,
    cup: (a, b) => `<path d="M21 23h22l-3 28H24z" fill="${a}"/><path d="M19 17h26v6H19z" fill="${b}"/><path d="M22 13h20v4H22z" fill="${b}"/><path d="M22.200 33h19.600l-1 10H23.200z" fill="${b}"/>`,
    books: (a, b) => `<path d="M17 41h31v8H17z" fill="${a}"/><path d="M20 32h26v8H20z" fill="${b}"/><path d="M18 23h27v8H18z" fill="${a}"/><path d="M23 23h3v8h-3zM40 41h3v8h-3z" fill="${b}"/>`,
    food: (a, b) => `<circle cx="32" cy="32" r="13" fill="${a}"/><circle cx="32" cy="32" r="8" fill="none" stroke="${b}" stroke-width="2"/><path d="M13 19v9M17 19v9M15 28v17M49 19c-3 3-3 8-3 12h3v14" fill="none" stroke="${a}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
    garden: (a, b) => `<path d="M32 40C18 38 15 28 16 18c11 1 17 9 16 22z" fill="${b}"/><path d="M32 40c0-12 5-17 15-18 1 10-4 17-15 18z" fill="${a}"/><path d="M24 40h16l-2 12H26z" fill="${a}"/>`,
    music: (a, b) => `<circle cx="32" cy="32" r="18" fill="${a}"/><circle cx="32" cy="32" r="12.500" fill="none" stroke="${b}" stroke-width="1.500"/><circle cx="32" cy="32" r="7" fill="${b}"/><circle cx="32" cy="32" r="1.800" fill="${a}"/>`,
    sweet: (a, b) => `<path d="M15 40 45 22a14 14 0 0 1 5 18z" fill="${b}"/><path d="M15 40h35v8H15z" fill="${a}"/><circle cx="38" cy="21" r="4" fill="${a}"/>`,
    campus: (a, b) => `<path d="M32 18 53 28 32 38 11 28z" fill="${a}"/><path d="M21 35v8c6 5 16 5 22 0v-8l-11 5z" fill="${b}"/><path d="M50 29v12" stroke="${a}" stroke-width="2.500" stroke-linecap="round"/>`,
    workshop: (a, b) => `<path d="M19 19h26v20H19z" fill="${a}"/><path d="M22.500 22.500h19v13h-19z" fill="${b}"/><path d="M14 42h36v4H14z" fill="${a}"/>`
};
export function thumb(c) {
    const h = hash(c.id), p = PAL[(h >>> 4) % PAL.length], kind = kindOf(c);
    const thing = THING[kind === "coffee" ? ["mug", "top", "cup"][(h >>> 9) % 3] : kind];
    return `<svg class="thumb" viewBox="0 0 64 64" aria-hidden="true"><path d="M0 0h64v64H0z" fill="${p[0]}"/>${thing(p[1], p[2])}</svg>`;
}
