/* Mekan kapaklari: her mekan icin turune ve kimligine gore cizilen kucuk bir sahne.
   Ayni mekan hep ayni kapagi alir. Baskasinin fotografi kullanilmaz. */
const KINDS = { "☕": "coffee", "📖": "books", "📚": "books", "🍽️": "food", "🍽": "food", "🌿": "garden", "🎵": "music", "🧇": "sweet", "🥐": "sweet", "🎓": "campus", "🔧": "workshop" };
/** Veritabaninda tur, eski "emoji" alaninda durur; ekranda emoji gosterilmez. */
export const kindOf = (c) => KINDS[c.emoji] || "coffee";
export const KIND_ICON = { coffee: "coffee", books: "book-open", food: "utensils", garden: "leaf", music: "music", sweet: "cake-slice", campus: "graduation-cap", workshop: "wrench" };
export const KIND_VALUE = { coffee: "☕", books: "📖", food: "🍽️", garden: "🌿", music: "🎵", sweet: "🧇", campus: "🎓", workshop: "🔧" };

const hash = (s) => [...s].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261);
// duvar, duvar koyu, masa, masa koyu, vurgu
const PAL = [
    ["#E9D3B4", "#DDBF97", "#8A5630", "#6E4223", "#B9532F"], ["#CBD8C4", "#B4C6AC", "#7C5433", "#624026", "#3F7A58"],
    ["#F0CFA6", "#E5B983", "#7A4A2B", "#5F371E", "#2F6B66"], ["#C6D3DC", "#ABBDCA", "#86583A", "#69422A", "#C4683A"],
    ["#EBC9BE", "#DDB0A2", "#75472C", "#5B351F", "#7D3F4C"], ["#D9CDBB", "#C6B69E", "#6B4329", "#52311C", "#C98A1E"]
];
const CREAM = "#FFF9EF", DARK = "#3A2417";
const cup = (x, y, c) => `<g transform="translate(${x} ${y})"><path d="M20-26h8a9 9 0 0 1 0 18h-8" fill="none" stroke="${CREAM}" stroke-width="5"/>
    <path d="M-22-32h44v14a18 18 0 0 1-18 18h-8a18 18 0 0 1-18-18z" fill="${CREAM}"/><path d="M-22-25h44v6h-44z" fill="${c}"/><rect x="-30" y="0" width="60" height="5" rx="2.5" fill="${CREAM}"/>
    <path d="M-8-40c-5-6 5-9 0-16M8-40c-5-6 5-9 0-16" fill="none" stroke="${CREAM}" stroke-width="3" stroke-linecap="round" opacity=".85"/></g>`;
const plant = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-22C-4-44-22-48-28-46-26-32-14-22 0-22zM0-22C4-50 22-58 30-55 28-38 14-22 0-22zM0-20C-3-46-4-62 2-70 10-58 8-38 0-20z" fill="#4F7F5B"/><path d="M0-22C4-50 22-58 30-55 20-46 8-36 0-22z" fill="#3D6A4A"/><path d="M-14-22h28l-4 22h-20z" fill="#C06A42"/><path d="M-16-24h32v6h-32z" fill="#A95733"/></g>`;
const books = (x, y, c) => `<g transform="translate(${x} ${y})"><rect x="-34" y="-11" width="68" height="11" rx="2" fill="${c}"/><rect x="-28" y="-21" width="58" height="10" rx="2" fill="#E3B565"/><rect x="-31" y="-31" width="54" height="10" rx="2" fill="#4B6F7C"/><path d="M-22-11h5v11h-5zM-16-21h4v10h-4zM10-31h5v10h-5z" fill="${CREAM}" opacity=".8"/></g>`;
const laptop = (x, y) => `<g transform="translate(${x} ${y})"><rect x="-36" y="-48" width="72" height="45" rx="5" fill="${DARK}"/><rect x="-31" y="-43" width="62" height="35" rx="2" fill="#DDE8E6"/><path d="M-24-34h26M-24-26h38M-24-18h20" stroke="#6F9490" stroke-width="3" stroke-linecap="round"/><path d="M-46-4h92l-4 5h-84z" fill="#C9BBAA"/></g>`;
const THING = {
    coffee: (p) => cup(188, 118, p[4]) + plant(262, 118, .62),
    books: (p) => books(166, 118, p[4]) + cup(244, 118, p[4]),
    food: (p) => `<g transform="translate(192 118)"><rect x="-52" y="-4" width="104" height="5" rx="2.5" fill="${CREAM}"/><path d="M-42-5a42 34 0 0 1 84 0z" fill="#D9D3CB"/><path d="M-32-9a32 25 0 0 1 24-21" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cy="-42" r="5" fill="${p[4]}"/></g>` + plant(276, 118, .55),
    garden: (p) => plant(150, 118, 1) + cup(208, 118, p[4]) + plant(270, 118, .8),
    music: (p) => `<g transform="translate(166 118)"><rect x="-44" y="-20" width="88" height="20" rx="4" fill="${DARK}"/><ellipse cy="-21" rx="33" ry="8" fill="#1F1512"/><ellipse cy="-21" rx="11" ry="3" fill="${p[4]}"/><path d="M36-22V-42l-14 16" fill="none" stroke="#D9D3CB" stroke-width="3" stroke-linecap="round"/></g>` + cup(256, 118, p[4]),
    sweet: (p) => `<g transform="translate(168 118)"><rect x="-44" y="-4" width="88" height="5" rx="2.5" fill="${CREAM}"/><rect x="-32" y="-18" width="64" height="14" rx="5" fill="#D9963F"/><rect x="-28" y="-31" width="56" height="13" rx="5" fill="#E8AE58"/><path d="M-22-31c0-8 44-8 44 0 0 5-6 3-8 8-3 5-7-1-10-3s-8 6-12 2-14 0-14-7z" fill="#6B3A22"/><circle cy="-41" r="6" fill="${p[4]}"/></g>` + cup(250, 118, p[4]),
    campus: (p) => laptop(172, 118) + cup(256, 118, p[4]),
    workshop: (p) => laptop(160, 118) + `<g transform="translate(250 118)"><rect x="-26" y="-46" width="52" height="46" rx="5" fill="${p[4]}"/><rect x="-18" y="-38" width="36" height="26" rx="2" fill="${CREAM}"/><path d="M0-38v9M-5-29H5l-5 7z" stroke="${DARK}" stroke-width="2" fill="${DARK}"/><rect x="-9" y="-18" width="18" height="6" fill="#E3B565"/></g>`
};

export function cover(c) {
    const h = hash(c.id), p = PAL[h % PAL.length], arch = h & 64, dusk = h & 128, flip = h & 256, lamps = (h >>> 9) % 3 + 1;
    const sky = dusk ? ["#F3B98A", "#E98F6A", "#8D5A5B"] : ["#BFDDE6", "#F6D98F", "#7FA38A"], id = "w" + (h % 1e7);
    const win = `<g transform="translate(${flip ? 300 : 22} 14)"><defs><clipPath id="${id}"><path d="${arch ? "M0 86V38a39 38 0 0 1 78 0V86z" : "M0 86V6a6 6 0 0 1 6-6H72a6 6 0 0 1 6 6V86z"}"/></clipPath></defs>
        <g clip-path="url(#${id})"><path d="M0 0h78v86H0z" fill="${sky[0]}"/><circle cx="${flip ? 24 : 54}" cy="34" r="11" fill="${sky[1]}"/><path d="M0 66 20 44l14 14 18-22 26 28v22H0z" fill="${sky[2]}"/><path d="M0 76c20-12 50-10 78-2v12H0z" fill="#4F7F5B"/><path d="M39 0v86M0 50h78" stroke="${CREAM}" stroke-width="4"/></g>
        <path d="${arch ? "M0 86V38a39 38 0 0 1 78 0V86z" : "M0 86V6a6 6 0 0 1 6-6H72a6 6 0 0 1 6 6V86z"}" fill="none" stroke="${CREAM}" stroke-width="5"/></g>`;
    const shelf = `<g transform="translate(${flip ? 24 : 306} 52)"><rect y="26" width="70" height="5" rx="2" fill="${p[3]}"/>${[0, 1, 2, 3, 4].map((i) => { const k = (h >>> (i * 3)) % 4, H = 16 + k * 2.5; return `<rect x="${5 + i * 10}" y="${26 - H}" width="8" height="${H}" rx="1.5" fill="${[p[4], "#E3B565", "#4B6F7C", CREAM][(k + i) % 4]}"/>`; }).join("")}</g>`;
    const lamp = Array.from({ length: lamps }, (_, i) => { const x = 200 + (i - (lamps - 1) / 2) * 62, y = 20 + ((h >>> i) & 1) * 7;
        return `<path d="M${x} 0V${y}" stroke="${DARK}" stroke-width="2"/><path d="M${x - 15} ${y + 13}a15 14 0 0 1 30 0z" fill="${p[4]}"/><circle cx="${x}" cy="${y + 14}" r="4" fill="#FFE9B0"/><path d="M${x - 14} ${y + 16}h28l16 34h-60z" fill="#FFE9B0" opacity=".16"/>`; }).join("");
    return `<svg class="cover" viewBox="0 0 400 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M0 0h400v150H0z" fill="${p[0]}"/><path d="M0 96h400v54H0z" fill="${p[1]}"/>${win}${shelf}${lamp}
        <path d="M0 118h400v32H0z" fill="${p[2]}"/><path d="M0 118h400v5H0z" fill="${p[3]}"/>${THING[kindOf(c)](p)}</svg>`;
}
