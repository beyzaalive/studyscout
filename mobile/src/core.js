/* Hesaplar: guncel durum, uzlasma, puan, yogunluk. Ekran ve veritabani bilmez. */

export const TTL_MIN = 90;          // bir bildirim kac dakika gecerli
export const PRESENCE_MIN = 10;     // Wi-Fi baglantisi kac dakika "burada" sayilir
export const NEAR_M = 100;           // konumla dogrulama yaricapi (firestore.rules ile ayni)
export const METRICS = ["occupancy", "noise", "temperature", "outlets"];
export const VALUES = {
    occupancy: ["empty", "medium", "full"],
    noise: ["low", "medium", "high"],
    temperature: ["cool", "comfortable", "warm"],
    outlets: ["yes", "few", "no"]
};
const OCC_PCT = { empty: 30, medium: 62, full: 90 };
const SCORE = {
    occupancy: { empty: 40, medium: 22, full: 4, none: 12 },
    noise: { low: 25, medium: 12, high: 2, none: 8 },
    outlets: { yes: 20, few: 10, no: 3, none: 6 },
    temperature: { comfortable: 10, cool: 6, warm: 5, none: 4 }
};

export function haversine(a, b) {
    if (!a || !b) return null;
    const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
    const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
    return Math.round(2 * 6371000 * Math.asin(Math.sqrt(x)));
}

export const ageMin = (r, now) => Math.max(0, (now - r.createdAt) / 60000);

/* Bir kisi ayni mekani on kere de bildirse tek oy sayilir: en son soyledigi. */
function latestPerUser(reports, field) {
    const seen = new Map();
    reports.forEach((r) => {
        if (!r[field]) return;
        const old = seen.get(r.uid);
        if (!old || r.createdAt > old.createdAt) seen.set(r.uid, r);
    });
    return [...seen.values()];
}

const weightOf = (r, now) => Math.max(0, 1 - ageMin(r, now) / TTL_MIN);

export function consensus(reports, field, now) {
    const rows = latestPerUser(reports, field);
    const by = {};
    let total = 0;
    rows.forEach((r) => {
        const w = weightOf(r, now), v = r[field];
        by[v] = by[v] || { w: 0, n: 0, ts: 0 };
        by[v].w += w; by[v].n += 1; by[v].ts = Math.max(by[v].ts, r.createdAt);
        total += w;
    });
    if (total <= 0) return { known: false, value: null, agree: 0, total: 0, reliability: 0, ageMin: null };
    const value = Object.keys(by).reduce((a, b) => (by[b].w > by[a].w ? b : a));
    const age = Math.max(0, (now - by[value].ts) / 60000);
    return {
        known: true, value, agree: by[value].n, total: rows.length, ageMin: age,
        reliability: Math.round((by[value].w / total) * Math.max(0, 1 - age / TTL_MIN) * 100)
    };
}

export const isValid = (r, now) => !r.hidden && ageMin(r, now) < TTL_MIN;

export function statusOf(reports, now) {
    const valid = reports.filter((r) => isValid(r, now)).sort((a, b) => b.createdAt - a.createdAt);
    const s = { reportCount: valid.length, latest: valid[0] || null };
    METRICS.forEach((m) => { s[m] = consensus(valid, m, now); });
    let num = 0, den = 0;
    latestPerUser(valid, "occupancy").forEach((r) => {
        const w = weightOf(r, now);
        num += OCC_PCT[r.occupancy] * w; den += w;
    });
    s.occupancy.pct = den > 0 ? Math.round(num / den) : null;
    return s;
}

export function isOpenAt(cafe, date) {
    if (cafe.closed) return false;
    if (cafe.openHour == null) return true;             // saati bilinmiyor: kapali sayma
    const h = date.getHours(), o = cafe.openHour, c = cafe.closeHour;
    if (o === c || (o === 0 && c === 24)) return true;
    return o < c ? h >= o && h < c : h >= o || h < c;   // gece yarisini gecenler de dogru
}

export function scoreOf(status, isOpen, distance) {
    if (!isOpen || !status.reportCount) return { score: 0, reasons: [] };
    let total = 0;
    const reasons = [], good = { empty: "empty", low: "quiet", yes: "outlets" };
    Object.keys(SCORE).forEach((f) => {
        const m = status[f];
        if (!m.known) { total += SCORE[f].none; return; }
        total += SCORE[f][m.value] * (0.4 + 0.6 * m.reliability / 100);
        if (good[m.value] && m.reliability >= 40) reasons.push(good[m.value]);
    });
    if (distance != null) {
        if (distance <= 250) { total += 5; reasons.push("near"); }
        else if (distance <= 900) total += 3;
        else if (distance <= 1800) total += 1;
    }
    return { score: Math.round(Math.min(100, total)), reasons: reasons.slice(0, 4) };
}

export function trendOf(reports) {
    const b = {};
    reports.forEach((r) => {
        if (r.hidden || !r.occupancy) return;
        const h = new Date(r.createdAt).getHours();
        (b[h] = b[h] || []).push(OCC_PCT[r.occupancy]);
    });
    return Array.from({ length: 17 }, (_, i) => i + 7).map((hour) => ({
        hour, pct: b[hour] ? Math.round(b[hour].reduce((x, y) => x + y, 0) / b[hour].length) : null
    }));
}

/** Konuma gore icinde bulunulabilecek mekanlar, en yakini once. Konum kabaysa bos. */
export function nearbyCafes(cafes, p) {
    if (!p || p.accuracy > 150) return [];
    return cafes.filter((c) => c.visible !== false && !c.closed && haversine(p, c) <= NEAR_M)
        .sort((a, b) => haversine(p, a) - haversine(p, b));
}

/** Bir sorunun cevaplari: { yes, no, last } */
export function tally(answers, commentId) {
    const a = answers.filter((x) => x.commentId === commentId);
    return { yes: a.filter((x) => x.value === "yes").length, no: a.filter((x) => x.value === "no").length,
        last: a.length ? Math.max(...a.map((x) => x.at)) : null };
}

/* Mekan basina, son PRESENCE_MIN dakikada Wi-Fi'a bagli gorunen kisi sayisi */
export function connectedCounts(presence, now) {
    const out = {};
    presence.forEach((p) => {
        if (now - p.lastSeen < PRESENCE_MIN * 60000) out[p.cafeId] = (out[p.cafeId] || 0) + 1;
    });
    return out;
}

export function buildCafes(data, position, favorites, now) {
    const counts = connectedCounts(data.presence, now);
    const list = data.cafes.map((c) => {
        const reports = data.reports.filter((r) => r.cafeId === c.id);
        const status = statusOf(reports, now);
        const distance = haversine(position, c);
        const isOpen = isOpenAt(c, new Date(now));
        return { ...c, status, distance, isOpen, connected: counts[c.id] || 0,
            favorite: favorites.includes(c.id), ...scoreOf(status, isOpen, distance) };
    });
    return list.sort((a, b) => (a.distance ?? 1e12) - (b.distance ?? 1e12) || a.name.localeCompare(b.name));
}
