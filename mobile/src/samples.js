/* Deneme icin uydurma mekanlar. Uzerlerinde ORNEK yazar, gercek isletme degildir. */
export const SAMPLE_CAFES = [
    ["Arabica", "Merkez", "Central district", "☕", 37.2153, 28.3636, 8, 23],
    ["Biblion", "Üniversite civarı", "University area", "📚", 37.1645, 28.3725, 9, 22],
    ["BrewMood", "Park yolu", "Park road", "🥐", 37.2120, 28.3585, 7, 24],
    ["Kitap Kahve", "Eski meydan", "Old town square", "📖", 37.2178, 28.3668, 10, 21],
    ["Nota Cafe", "İstasyon caddesi", "Station road", "🎵", 37.2092, 28.3672, 8, 23],
    ["Campus Hub", "B Blok", "Faculty building B", "🎓", 37.1612, 28.3762, 0, 24]
].map(([name, areaTr, areaEn, emoji, lat, lng, openHour, closeHour]) =>
    ({ name, areaTr, areaEn, emoji, lat, lng, openHour, closeHour, sample: true, visible: true, closed: false }));
