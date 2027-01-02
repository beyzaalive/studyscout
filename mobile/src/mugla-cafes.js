/* Mugla'daki gercek mekanlar. Kaynak: OpenStreetMap katkicilari (ODbL), 27 Aralik 2026.
   Ad ve konum oradan gelir; saatini bilmediklerimizde saat yazmaz. Kimlik sabit: iki kez eklenmez. */
const cafe = (prefix) => ([id, name, areaTr, areaEn, emoji, lat, lng, openHour, closeHour]) => ({
    id: prefix + id,
    data: { name, areaTr, areaEn, emoji, lat, lng, visible: true, closed: false, ...(openHour == null ? {} : { openHour, closeHour }) }
});
const OSM = [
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
];
/* Kotekli ve kampus. Kaynak: Overture Maps Places 2026-12-16 (Meta: CDLA-Permissive-2.0, Foursquare: Apache-2.0). */
const KOTEKLI = [
    ["42531240-2253", "CoffeeMin", "MSKÜ kampüsü, Mühendislik Fakültesi yanı", "MSKU campus, next to Engineering Faculty", "☕", 37.162556, 28.375231],
    ["bf92f8f6-98df", "Türk Evi Kafeteryası", "MSKÜ kampüsü", "MSKU campus", "🍽️", 37.164577, 28.372471],
    ["1ce97de5-7c66", "Mavi Çatı Kafeterya", "MSKÜ kampüsü", "MSKU campus", "🍽️", 37.17004, 28.376034],
    ["0417b332-b6e8", "İİBF Kantini", "MSKÜ kampüsü", "MSKU campus", "☕", 37.164463, 28.375029],
    ["62b5ff21-c66e", "Cafe De Son", "MSKÜ kampüsü", "MSKU campus", "☕", 37.170151, 28.375872],
    ["4c2e4a60-dce9", "Biblion Coffee & Library", "Kötekli, Sıtkı Koçman Cad.", "Kötekli, Sıtkı Koçman Cad.", "📖", 37.166859, 28.384497],
    ["60bd6780-dcb2", "Brew Mood Coffee & Tea", "Kötekli, 269. Sokak", "Kötekli, 269. Sokak", "☕", 37.168545, 28.382082],
    ["34f31fe1-4b27", "Lemoon", "Kötekli, 263. Sokak", "Kötekli, 263. Sokak", "🍽️", 37.167686, 28.379709],
    ["d97169cd-391c", "Coffee and Stuff", "Kötekli, 263. Sokak", "Kötekli, 263. Sokak", "☕", 37.168373, 28.38069],
    ["169ded21-93ca", "Trio Kültür & Sanat Cafe", "Kötekli, 286. Sokak", "Kötekli, 286. Sokak", "🎵", 37.168133, 28.379408],
    ["155695b3-fcd0", "GOA Kötekli", "Kötekli, Sıtkı Koçman Cad.", "Kötekli, Sıtkı Koçman Cad.", "☕", 37.168171, 28.382694],
    ["342a8ab3-973f", "Yemen Kahvesi", "Kötekli, 268. Sokak", "Kötekli, 268. Sokak", "☕", 37.168159, 28.38043],
    ["4fb24c7e-e86b", "Latife (Kötekli)", "Kötekli, Sıtkı Koçman Cad.", "Kötekli, Sıtkı Koçman Cad.", "☕", 37.168175, 28.382927],
    ["263cf54e-12b0", "Galata Cafe", "Kötekli, 263. Sokak", "Kötekli, 263. Sokak", "🌿", 37.168251, 28.380739],
    ["646f2b92-7251", "Yeşilçam Cafe", "Kötekli, Sıtkı Koçman Cad.", "Kötekli, Sıtkı Koçman Cad.", "☕", 37.164436, 28.386051],
    ["473500ae-8854", "Hâne Cafe", "Kötekli, Sıtkı Koçman Cad.", "Kötekli, Sıtkı Koçman Cad.", "☕", 37.171066, 28.378277],
    ["cd8c5981-1072", "Elano Coffee House", "Kötekli, Sıtkı Koçman Cad.", "Kötekli, Sıtkı Koçman Cad.", "☕", 37.167835, 28.382803],
    ["829c5959-66ef", "Social Park", "Kötekli, Sıtkı Koçman Cad.", "Kötekli, Sıtkı Koçman Cad.", "🌿", 37.167686, 28.383493],
    ["0f0e52e8-0606", "Soulmate Coffee & Bakery", "Kötekli, Sıtkı Koçman Cad.", "Kötekli, Sıtkı Koçman Cad.", "🥐", 37.169029, 28.381422],
    ["68979917-9686", "Roof Garden Coffee", "Kötekli, Sıtkı Koçman Cad.", "Kötekli, Sıtkı Koçman Cad.", "🌿", 37.167751, 28.38369],
    ["e0ba80d7-dba5", "Nazar Lugga", "Kötekli, 269. Sokak", "Kötekli, 269. Sokak", "☕", 37.168312, 28.382019],
    ["92fca366-80fc", "Pablo (Kötekli)", "Kötekli, 263. Sokak", "Kötekli, 263. Sokak", "☕", 37.168922, 28.381407],
    ["635ee14e-70ba", "Bayramefendi (Kötekli)", "Kötekli, 263. Sokak", "Kötekli, 263. Sokak", "☕", 37.168766, 28.381489],
    ["c3c52d02-b23c", "Ranj Akustik", "Kötekli, 274. Sokak", "Kötekli, 274. Sokak", "🎵", 37.169727, 28.379881],
    ["7809ec3f-0979", "Kahve Diyarı (Kötekli)", "Kötekli", "Kötekli", "☕", 37.170158, 28.379494],
    ["63f7cfe2-9fe1", "Mottobrew Coffee", "Kötekli, Sıtkı Koçman Cad.", "Kötekli, Sıtkı Koçman Cad.", "☕", 37.168892, 28.381613],
    ["589d1c17-4fec", "Cafe Ti Amo", "Kötekli, 274. Sokak", "Kötekli, 274. Sokak", "☕", 37.169979, 28.379633],
    ["a41946e7-7296", "Felix Coffee", "Kötekli, 274. Sokak", "Kötekli, 274. Sokak", "☕", 37.170006, 28.37957]
];
export const MUGLA_CAFES = KOTEKLI.map(cafe("ovt-")).concat(OSM.map(cafe("osm-")));
