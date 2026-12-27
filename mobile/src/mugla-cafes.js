/* Mugla'daki gercek mekanlar. Kaynak: OpenStreetMap katkicilari (ODbL), 27 Aralik 2026.
   Ad ve konum oradan gelir; saatini bilmediklerimizde saat yazmaz. Kimlik sabit: iki kez eklenmez. */
export const MUGLA_CAFES = [
    ["n6542554374", "Kahve Diyarı", "Menteşe merkez", "Menteşe centre", "☕", 37.21782, 28.35878],
    ["n6553849391", "Smooth Coffee", "Menteşe merkez", "Menteşe centre", "☕", 37.215226, 28.361969],
    ["n6560869938", "Bayramefendi Osmanlı Kahvecisi", "Menteşe merkez", "Menteşe centre", "☕", 37.214536, 28.362317],
    ["n6560869939", "Assos Cafe", "Menteşe merkez", "Menteşe centre", "☕", 37.214729, 28.36207],
    ["n9610736550", "Latife Coffee", "Menteşe merkez", "Menteşe centre", "☕", 37.215922, 28.362561],
    ["n9610736563", "Dimora Coffee & Kitchen", "Menteşe merkez", "Menteşe centre", "☕", 37.216043, 28.362611],
    ["n13415758301", "Mabolla Bookstore & Cafe", "Menteşe merkez", "Menteşe centre", "📖", 37.218151, 28.365007, 11, 19],
    ["n11392722249", "Blisss", "Menteşe merkez", "Menteşe centre", "☕", 37.213915, 28.362772, 9, 21],
    ["n6557336679", "Nazar Cafe & Restaurant", "Menteşe merkez", "Menteşe centre", "🍽️", 37.214438, 28.364573],
    ["n6560869944", "Corner Bistro", "Menteşe merkez", "Menteşe centre", "🍽️", 37.214218, 28.362346],
    ["n6560869952", "Leman Kültür Muğla", "Menteşe merkez", "Menteşe centre", "🍽️", 37.214115, 28.361957],
    ["n9610736551", "Telve Cafe & Bistro", "Menteşe merkez", "Menteşe centre", "🍽️", 37.216994, 28.360311],
    ["n9610736558", "Serpil Park", "Menteşe merkez", "Menteşe centre", "🌿", 37.216177, 28.362088],
    ["n13953736215", "Karia Teras Cafe", "Menteşe merkez", "Menteşe centre", "🌿", 37.207997, 28.359272],
    ["n13395381601", "Başka Şeyler", "Menteşe merkez", "Menteşe centre", "🎵", 37.216498, 28.363118],
    ["n14254469481", "Joplin", "Menteşe merkez", "Menteşe centre", "🎵", 37.210695, 28.359701],
    ["n10751422078", "Başka Kahve", "Kötekli, kampüs yakını", "Kötekli, near campus", "☕", 37.168756, 28.382178],
    ["n12364762414", "Coffy", "Kötekli, kampüs yakını", "Kötekli, near campus", "☕", 37.169777, 28.380699],
    ["n12365498255", "Arabica", "Kötekli, kampüs yakını", "Kötekli, near campus", "☕", 37.169359, 28.381187],
    ["n12365498265", "Waffle inn", "Kötekli, kampüs yakını", "Kötekli, near campus", "🧇", 37.169229, 28.381683],
    ["n6562325188", "Starbucks (Merkez)", "Menteşe merkez", "Menteşe centre", "☕", 37.21796, 28.358468],
    ["n9610736561", "Mackbear (Merkez)", "Menteşe merkez", "Menteşe centre", "☕", 37.21611, 28.362357],
    ["n10552799868", "Pablo", "Rüya Park çevresi", "Around Rüya Park", "☕", 37.193265, 28.369622],
    ["n11025891163", "Starbucks (Rüya Park)", "Rüya Park çevresi", "Around Rüya Park", "☕", 37.193052, 28.369601],
    ["n12365498236", "Mackbear (Kötekli)", "Kötekli, kampüs yakını", "Kötekli, near campus", "☕", 37.169855, 28.380598],
    ["w511502723", "Üniversite Kütüphanesi", "MSKÜ Kötekli kampüsü", "MSKU Kötekli campus", "📚", 37.163272, 28.372211]
].map(([id, name, areaTr, areaEn, emoji, lat, lng, openHour, closeHour]) => ({
    id: "osm-" + id,
    data: { name, areaTr, areaEn, emoji, lat, lng, visible: true, closed: false, ...(openHour == null ? {} : { openHour, closeHour }) }
}));
