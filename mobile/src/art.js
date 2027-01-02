/* Mekan kapaklari: turune gore temsili fotograf. Ayni mekan hep ayni fotografi alir. Kaynaklar: www/photos/KAYNAK.md */
const KINDS = { "☕": "coffee", "📖": "books", "📚": "books", "🍽️": "food", "🍽": "food", "🌿": "garden", "🎵": "music", "🧇": "sweet", "🥐": "sweet", "🎓": "campus", "🔧": "workshop" };
/** Veritabaninda tur, eski "emoji" alaninda durur; ekranda emoji gosterilmez. */
export const kindOf = (c) => KINDS[c.emoji] || "coffee";
export const KIND_ICON = { coffee: "coffee", books: "book-open", food: "utensils", garden: "leaf", music: "music", sweet: "cake-slice", campus: "graduation-cap", workshop: "wrench" };
export const KIND_VALUE = { coffee: "☕", books: "📖", food: "🍽️", garden: "🌿", music: "🎵", sweet: "🧇", campus: "🎓", workshop: "🔧" };

const hash = (s) => [...s].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261);
const PHOTOS = {coffee: [42, 431, 425, 766, 755, 635, 1060, 2, 0, 7, 395], books: [24, 1073, 180], food: [999, 488, 490, 292], garden: [163, 225], music: [39, 145, 1082], sweet: [835, 493, 429], campus: [6, 48, 20, 445], workshop: [36, 60, 534]};
export const PHOTO_CREDITS = "Alejandro Escamilla, Aleks Dorohovich, Aleksi Tappura, André Freitas, Annie Spratt, Carli Jean, Daniel Ruswick, Dogancan Ozturan, Galymzhan Abdugalimov, Glen Carrie, Jeff Sheldon, Jeffrey Deng, Karl Fredrickson, Linh Nguyen, Lucas Boesche, Lukas Budimaier, Luke Chesser, Monstruo Estudio, Olenka Kotyk, Padurariu Alexandru, Patrick Tomasso, Todd Quackenbush, Vadim Sherbakov, Vee O, Webvilla";

export function cover(c) {
    const list = PHOTOS[kindOf(c)];
    return `<img class="cover" src="photos/${list[hash(c.id) % list.length]}.webp" alt="" loading="lazy" decoding="async">`;
}
