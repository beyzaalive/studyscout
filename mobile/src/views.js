/* ==========================================================
   StudyScout mobil: ekranlar
   ========================================================== */
import L from "./leaflet-global.js";
import "leaflet.heat";
import "leaflet/dist/leaflet.css";
import { I18N } from "./i18n.js";
import { App } from "./app.js";
import { icon } from "./icons.js";
import { cover, PHOTO_CREDITS, kindOf, KIND_ICON, KIND_VALUE } from "./art.js";
import { TTL_MIN, METRICS, VALUES, tally } from "./core.js";

const t = (k, v) => I18N.t(k, v);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const META = {
    occupancy: { icon: "users", empty: ["chip-low", "level-1"], medium: ["chip-mid", "level-2"], full: ["chip-high", "level-3"] },
    noise: { icon: "volume-2", low: ["chip-low", "volume-x"], medium: ["chip-mid", "volume-1"], high: ["chip-high", "volume-2"] },
    temperature: { icon: "thermometer", cool: ["chip-cool", "snowflake"], comfortable: ["chip-low", "smile"], warm: ["chip-high", "sun"] },
    outlets: { icon: "plug", yes: ["chip-low", "plug-zap"], few: ["chip-mid", "plug"], no: ["chip-high", "unplug"] }
};
const FILTERS = ["all", "campus", "kotekli", "quiet", "outlets", "empty", "near", "open", "favorite"];
const FILTER_ICON = { quiet: "volume-x", outlets: "plug", empty: "users", near: "map-pin", open: "clock", favorite: "star" };
const kindIcon = (c) => icon(KIND_ICON[kindOf(c)]);
const sampleChip = () => `<span class="sample-chip">${t("sampleBadge")}</span>`;

const chip = (m, v) => v ? `<span class="status-chip ${META[m][v][0]}">${icon(META[m][v][1])}${esc(I18N.value(m, v))}</span>`
    : `<span class="status-chip chip-unknown">${t("noData")}</span>`;
const chipsOf = (r) => METRICS.filter((m) => r[m]).map((m) => chip(m, r[m])).join("");
const track = (pct) => `<div class="track ${pct == null ? "none" : pct < 45 ? "" : pct < 75 ? "mid" : "high"}"><span style="width:${pct ?? 0}%"></span></div>`;
const initials = (n) => String(n).trim().split(/\s+/).map((w) => w[0] || "").join("").slice(0, 2).toUpperCase() || "?";
const eyebrow = (k) => `<p class="eyebrow">${t(k)}</p>`;
const btn = (act, label, cls = "", attrs = "") => `<button type="button" class="button ${cls}" data-act="${act}" data-busy ${attrs}>${label}</button>`;
const heading = (eb, title, desc) => `<div class="section-heading">${eb ? eyebrow(eb) : ""}<h2>${t(title)}</h2>${desc ? `<p class="section-description">${desc}</p>` : ""}</div>`;
const footer = () => `<footer class="footer"><div class="footer-brand">StudyScout<span>.</span></div><p>${t("tagline")}</p></footer>`;
const wrap = (html) => `<div class="view view-enter">${html}</div>${footer()}`;
const sampleTag = (c) => c.sample ? `<span class="photo-label">${t("sampleBadge")}</span>` : "";
const canPost = () => App.user && !App.user.isBlocked;

function filtered() {
    const q = App.search.trim().toLocaleLowerCase("tr"), f = App.filter;
    return App.cafes().filter((c) => {
        if (q && !(c.name + " " + c.areaTr + " " + c.areaEn).toLocaleLowerCase("tr").includes(q)) return false;
        const s = c.status;
        return f === "campus" || f === "kotekli" ? c.area === f : f === "quiet" ? s.noise.value === "low" : f === "outlets" ? s.outlets.value === "yes"
            : f === "empty" ? s.occupancy.value === "empty" : f === "near" ? c.distance != null && c.distance <= 1500
            : f === "open" ? c.isOpen && c.openHour != null : f === "favorite" ? c.favorite : true;
    });
}

const fav = (c) => `<button type="button" class="fav-button" data-act="fav" data-id="${c.id}" aria-pressed="${c.favorite}" aria-label="${t(c.favorite ? "removeFromFavorites" : "addToFavorites")}">${icon("star", c.favorite ? "filled" : "")}</button>`;

function card(c) {
    const s = c.status, pct = s.occupancy.pct;
    return `<article class="cafe-card" data-act="go" data-to="detail" data-id="${c.id}">
        <div class="cafe-photo">${cover(c)}${sampleTag(c)}${fav(c)}
            ${c.isOpen ? "" : `<span class="closed-flag">${t("closedNow")}</span>`}</div>
        <div class="cafe-info">
            <div class="cafe-title-row"><h3>${esc(c.name)}</h3><span class="connected-tag">${icon("wifi")}${c.connected}</span></div>
            <p class="cafe-area">${icon("map-pin")}${esc(I18N.area(c))}${c.distance != null ? `<span class="distance-tag">${I18N.distance(c.distance)}</span>` : ""}</p>
            ${s.reportCount ? `<div class="status-row">${METRICS.slice(1).filter((m) => s[m].known).map((m) => chip(m, s[m].value)).join("")}
                <span class="occupancy-value">${pct != null ? t("percentFull", { n: pct }) : ""}</span></div>${track(pct)}` : ""}
            <p class="muted">${s.latest ? t("updatedAgo", { time: I18N.ago(App.age(s.latest)) }) + (c.sampled ? sampleChip() : "") : t("noValidReport", { ttl: TTL_MIN })}</p>
            <button type="button" class="card-footer" style="width:100%;background:none;border-left:0;border-right:0;border-bottom:0;color:inherit;min-height:44px;align-items:center" data-act="go" data-to="detail" data-id="${c.id}"><span>${t("viewDetails")}</span>${icon("arrow-right")}</button>
        </div></article>`;
}

function bestPick() {
    const b = App.cafes().filter((c) => c.score > 0).sort((x, y) => y.score - x.score)[0];
    if (!b) return "";
    const C = 2 * Math.PI * 27;
    return `<div class="best-pick" data-act="go" data-to="detail" data-id="${b.id}">
        <div class="best-pick-art">${kindIcon(b)}</div>
        <div class="best-pick-body">${eyebrow("bestPickEyebrow")}<h3>${esc(b.name)}</h3>${b.sampled ? sampleChip() : ""}
            <div class="best-pick-reasons">${b.reasons.map((r) => `<span class="status-chip chip-low">${t("reason_" + r)}</span>`).join("")}</div></div>
        <div class="best-pick-score"><div class="score-ring"><svg viewBox="0 0 64 64">
            <circle cx="32" cy="32" r="27" fill="none" stroke="var(--track)" stroke-width="6"/>
            <circle cx="32" cy="32" r="27" fill="none" stroke="var(--green)" stroke-width="6" stroke-linecap="round" stroke-dasharray="${C * b.score / 100} ${C}"/></svg>
            <b>${b.score}</b></div><small>${t("matchScore")}</small></div></div>`;
}

/* Bildirim yapabilir mi, yapamazsa neden? */
function gate() {
    const box = (cls, ic, title, body, action = "") =>
        `<div class="gate ${cls}"><span class="gate-icon">${icon(ic)}</span><div><b>${title}</b>${body}${action ? `<br>${action}` : ""}</div></div>`;
    if (!App.user) return { ok: false, html: box("block", "lock", t("gateLogin"), t("gateLoginBody"), btn("signin", t("signIn"))) };
    const { cafeId, reason, via, options } = App.here, c = cafeId && App.cafe(cafeId);
    if (c && via === "near") return { ok: true, html: box("ok", "map-pin", esc(t("gateNear", { name: c.name })), t("gateNearBody", { ttl: TTL_MIN })) +
        (options.length > 1 ? `<div class="form-group"><h3>${t("whichSpot")}</h3><div class="filter-chips" style="flex-wrap:wrap">${options.map((id) => App.cafe(id)).filter(Boolean).map((o) =>
            `<button type="button" class="chip${o.id === cafeId ? " active" : ""}" aria-pressed="${o.id === cafeId}" data-act="pickhere" data-id="${o.id}">${esc(o.name)}</button>`).join("")}</div></div>` : "") };
    if (c) return { ok: true, html: box("ok", "check", esc(t("gateOk", { name: c.name })), t("gateOkBody2", { ttl: TTL_MIN })) };
    if (App.checking) return { ok: false, html: box("", "map-pin", t("gateChecking"), t("gateCheckingBody")) };
    const known = ["web", "permission", "location_off", "no_wifi", "blocked"].includes(reason);
    const again = reason === "web" || reason === "blocked" ? "" : btn("check", t("checkAgain"), "ghost");
    return { ok: false, html: known ? box("block", "wifi", t("gate_" + reason), t("gate_" + reason + "Body"), again)
        : box("block", "map-pin", t("gateNotHere"), t(App.user.isAdmin ? "gateNotHereAdmin" : "gateNotHereBody"), again) };
}

const flagBtn = (kind, x) => x.sample || (App.user && x.uid === App.user.uid) ? "" : `<button type="button" class="button link" data-act="flag" data-kind="${kind}" data-id="${x.id}">${t("flag")}</button>`;
const checkCard = (act, on, title, note) => `<button type="button" class="check-card${on ? " checked" : ""}" role="checkbox" aria-checked="${on}" data-act="${act}"><span class="check-box">${icon("check")}</span><span class="check-text"><b>${title}</b><small>${note}</small></span></button>`;
/* Sorunun cevaplari; mekandaysan evet / hayir dugmeleri */
function answerBox(x) {
    const n = tally(App.data.answers, x.id), mine = App.user && x.uid === App.user.uid;
    const sum = n.last ? `<div class="feed-chips"><span class="status-chip chip-low">${icon("thumbs-up")}${t("yes")} ${n.yes}</span><span class="status-chip chip-high">${icon("thumbs-down")}${t("no")} ${n.no}</span></div><p class="muted">${t("lastAnswer", { time: I18N.ago(App.age({ createdAt: n.last })) })}</p>`
        : `<p class="muted">${t("noAnswers")}</p>`;
    const ask = mine || !canPost() ? "" : App.isHere(x.cafeId)
        ? `<div class="row-actions">${[["yes", "thumbs-up"], ["no", "thumbs-down"]].map(([v, i]) => btn("answer", icon(i) + t(v), "ghost small", `data-id="${x.id}" data-cafe="${x.cafeId}" data-v="${v}"`)).join("")}</div>`
        : `<p class="muted">${t("onlyThereAnswers")}</p>`;
    return sum + ask;
}
const commentItem = (x) => x.hidden ? removed(x) : `<div class="feed-item"><div class="avatar">${x.question ? icon("circle-help") : esc(initials(x.name))}</div>
    <div class="feed-body"><div class="feed-head"><b>${esc(x.name)}</b><time>${I18N.ago(App.age(x))}</time></div><p class="feed-text">${esc(x.text)}</p>${x.question ? answerBox(x) : ""}
    ${App.user && x.uid === App.user.uid ? `<button type="button" class="button link" data-act="delcomment" data-id="${x.id}">${t("delete")}</button>` : flagBtn("comments", x)}</div></div>`;
const removed = (x) => `<div class="feed-item removed"><div class="feed-body">${icon("ban")}${t("hiddenByAdmin", { reason: t("reason_" + ((x.moderation || {}).reason || "spam")) })} · ${I18N.ago(App.age(x))}</div></div>`;

let bigMap = null, homeMap = null;
const HEAT_FULL = 10;       // bu kadar bagli kisi = en sicak renk
const LABEL_ZOOM = 17;      // adlar bu yakinliktan itibaren yazilir, yoksa ust uste biner
const PIN = { empty: "var(--green)", medium: "var(--amber)", full: "var(--red)" };

/* mini: ana sayfadaki kucuk harita. Tek parmak sayfayi kaydirir, iki parmak ya da cift dokunma haritayi
   buyutur. Buyutuldukten sonra tek parmakla da gezilir; haritanin disina dokununca sayfa kaydirmaya doner. */
function makeMap(el, mini) {
    const map = L.map(el, { zoomControl: false, attributionControl: true, ...(mini ? { dragging: false, scrollWheelZoom: false, boxZoom: false, keyboard: false } : {}) });
    map.attributionControl.setPrefix(false);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(map);
    L.control.zoom({ position: "topright" }).addTo(map);
    const layer = L.layerGroup().addTo(map);
    const labels = () => el.classList.toggle("show-labels", map.getZoom() >= LABEL_ZOOM || App.cafes().length <= 6);
    map.on("zoomend", labels);
    let framed = "", framing = false, touched = false;
    map.on("zoomstart", () => { if (framing) return; touched = true; if (mini) map.dragging.enable(); });
    const release = (e) => { if (!el.contains(e.target)) map.dragging.disable(); };
    if (mini) document.addEventListener("pointerdown", release);
    const frame = () => {
        const cafes = App.cafes(), p = App.position;
        const near = p && cafes.some((c) => c.distance < 3000);
        const key = near ? "me" : cafes.length ? "all" : "none";
        if (framed === key || framed === "me" || touched) return;      // kullanici haritayi gezerken geri cekme
        framed = key; framing = true;
        if (near) map.setView([p.lat, p.lng], 15, { animate: false });
        else if (cafes.length) map.fitBounds((cafes.some((c) => c.area === "kotekli") ? cafes.filter((c) => c.area !== "centre") : cafes).map((c) => [c.lat, c.lng]), { padding: [45, 45], maxZoom: 16, animate: false });
        else map.setView(p ? [p.lat, p.lng] : [37.2153, 28.3636], 14, { animate: false });
        framing = false;
    };
    frame();
    const heat = L.heatLayer([], { radius: 55, blur: 35, minOpacity: 0.35, max: 1, maxZoom: 1, gradient: { 0.2: "#6fb583", 0.55: "#e3b34a", 0.9: "#be4536" } }).addTo(map);
    return { el, map, destroy() { document.removeEventListener("pointerdown", release); L.Util.cancelAnimFrame(heat._frame); map.remove(); }, update() {
        frame(); labels();
        const cafes = App.cafes();
        heat.setLatLngs(cafes.filter((c) => c.connected).map((c) => [c.lat, c.lng, Math.min(1, 0.15 + c.connected / HEAT_FULL)]));
        layer.clearLayers();
        if (App.position) {
            const me = [App.position.lat, App.position.lng];
            L.circle(me, { radius: 120, color: "#3E7A55", weight: 1.5, dashArray: "5 5", fillColor: "#3E7A55", fillOpacity: 0.12, interactive: false }).addTo(layer);
            L.marker(me, { interactive: false, icon: L.divIcon({ className: "", iconSize: [18, 18], html: '<div class="me-dot"></div>' }) }).addTo(layer);
        }
        cafes.forEach((c) => {
            L.marker([c.lat, c.lng], { alt: c.name, title: c.name, zIndexOffset: c.connected * 100, icon: L.divIcon({ className: "", iconSize: [0, 0],
                html: `<div class="spot-pin" style="--pin:${PIN[c.status.occupancy.value] || "var(--brown)"}"><i><b>${kindIcon(c)}</b></i>${c.connected ? `<em>${c.connected}</em>` : ""}<small>${esc(c.name)}</small></div>` }) })
                .on("click", () => App.go("detail", { id: c.id })).addTo(layer);
        });
    } };
}
const legend = () => `<div class="map-legend">${[["--green", "legendEmpty"], ["--amber", "legendMedium"], ["--red", "legendFull"], ["--brown", "legendNoData"]].map(([c, k]) => `<span><i style="background:var(${c})"></i>${t(k)}</span>`).join("")}</div>`;
const importBtn = () => { const n = App.user && App.user.isAdmin && App.loaded ? App.missingCafes().length : 0; return n ? `<div style="margin-top:12px">${btn("importcafes", icon("coffee") + t("importCafes", { n }), "block")}</div>` : ""; };
/* Yonetici bildirim yaparken: buranin Wi-Fi'i kayitli degilse eklemeyi onerir */
function wifiBox() {
    const id = App.here.via === "near" && App.here.cafeId;
    if (!id || !App.user.isAdmin || App.data.aps.some((a) => a.cafeId === id)) return "";
    return `<div class="form-card" style="margin-top:14px"><h3 style="margin:0 0 6px">${t("linkWifiTitle")}</h3><p class="section-description" style="margin:0 0 12px">${t("linkWifiHint")}</p>${btn("linkwifi", icon("wifi") + t("linkWifi"), "ghost block", `data-id="${id}"`)}</div>`;
}

export const Views = {
    esc,

    chrome() {
        document.getElementById("topbar").innerHTML = `<button type="button" class="brand" data-act="go" data-to="home">StudyScout<span>.</span></button><div class="topbar-spacer"></div>
            <div class="topbar-tools"><div class="lang-toggle">${["tr", "en"].map((l) => `<button type="button" data-act="lang" data-v="${l}" class="${App.lang === l ? "active" : ""}" aria-pressed="${App.lang === l}">${l.toUpperCase()}</button>`).join("")}</div>
            <button type="button" class="icon-button" data-act="theme" aria-label="${t("appearance")}">${icon(App.theme === "dark" ? "sun" : "moon")}</button></div>`;
        const tabs = [["home", "house", "navHome"], ["map", "map", "navMap"], ["report", "square-pen", "navReport"]];
        if (App.user && App.user.isAdmin) tabs.push(["admin", "shield", "navAdmin"]);
        tabs.push(["profile", "user", "navProfile"]);
        const on = App.view === "detail" ? "home" : App.view;
        document.getElementById("tabbar").innerHTML = tabs.map(([v, i, k]) =>
            `<button type="button" data-act="go" data-to="${v}" class="${on === v ? "active" : ""}" ${on === v ? 'aria-current="page"' : ""}>${icon(i)}${t(k)}</button>`).join("");
    },

    sheet: (title, options) => `<div role="dialog" aria-modal="true"><h3>${title}</h3>${options.map(([v, label, danger]) =>
        btn("sheet", label, "block" + (danger ? " danger" : " ghost"), `data-v="${v}"`)).join("")}${btn("sheet", t("cancel"), "link")}</div>`,

    /* ---------- ana sayfa ---------- */
    results() {
        const rows = filtered();
        if (!App.loaded) return `<div class="empty-state">${App.error ? t("loadError") : t("loading")}</div>`;
        if (!App.cafes().length) return `<div class="empty-state"><b>${t("noSpotsYet")}</b><br>${t("noSpotsYetHint")}</div>`;
        return rows.length ? `<div class="cafe-grid">${rows.map(card).join("")}</div>`
            : `<div class="empty-state"><b>${t("noResults")}</b><br>${t("noResultsHint")}</div>`;
    },
    home: () => wrap(`<section class="hero">
        <h1 class="brand-name">STUDY<br><span>SCOUT</span></h1><h2 class="hero-title">${t("heroTitle")}</h2>
        <form class="search-form"><span class="search-icon">${icon("search")}</span>
            <input type="search" data-bind="search" aria-label="${t("search")}" placeholder="${t("searchPlaceholder")}" value="${esc(App.search)}"></form>
        <div class="filter-chips">${FILTERS.map((f) => `<button type="button" class="chip${App.filter === f ? " active" : ""}" aria-pressed="${App.filter === f}" data-act="filter" data-v="${f}">${FILTER_ICON[f] ? icon(FILTER_ICON[f]) : ""}${t("filter" + f[0].toUpperCase() + f.slice(1))}</button>`).join("")}</div>
        </section>${importBtn()}${bestPick()}${heading("mapEyebrow", "homeMapTitle")}
        <div class="map-shell"><div id="home-map" class="mini-map"></div>${legend()}</div>${btn("go", icon("map") + t("openBigMap"), "ghost block", 'data-to="map"')}
        ${heading("nearbyEyebrow", "nearbyTitle")}<div id="results">${Views.results()}</div>`),

    /* ---------- isi haritasi ---------- */
    map: () => `<div class="map-view"><div class="map-head"><h1>${t("mapTitle")}</h1><p class="section-description">${t("mapDesc")}</p></div>
        <div id="map"></div><div class="map-foot"><div class="heat-scale">${t("legendLow")}<i></i>${t("legendHigh")}</div><div id="map-note"></div></div></div>`,
    mapMount() { bigMap = makeMap(document.getElementById("map"), false); Views.mapUpdate(); },
    mapUpdate() {
        bigMap.update();
        document.getElementById("map-note").textContent = App.cafes().some((c) => c.connected) ? "" : t("noConnected");
    },
    mapDestroy() { if (bigMap) { bigMap.destroy(); bigMap = null; } },

    /* Ana sayfa her yenilendiginde ayni harita yerine geri konur, bastan kurulmaz. */
    homeMapMount() {
        const slot = document.getElementById("home-map");
        if (homeMap) { slot.replaceWith(homeMap.el); homeMap.map.invalidateSize(false); }
        else homeMap = makeMap(slot, true);
        homeMap.update();
    },
    homeMapDestroy() { if (homeMap) { homeMap.destroy(); homeMap = null; } },

    /* ---------- detay ---------- */
    detail({ id }) {
        const c = App.cafe(id);
        const back = `<button type="button" class="back-link" data-act="back">${icon("arrow-left")}${t("back")}</button>`;
        if (!c) return wrap(back + `<div class="empty-state">${t("loading")}</div>`);
        const s = c.status, occ = s.occupancy;
        const here = App.isHere(c.id);
        const reports = App.reportsOf(id).slice(0, 10);
        const comments = App.data.comments.filter((x) => x.cafeId === id);
        const time = (d) => d.known ? t("updatedAgo", { time: I18N.ago(d.ageMin) }) : t("noValidReport", { ttl: TTL_MIN });
        const agree = (d) => d.known && d.total > 1 ? `<span class="consensus${d.agree > 1 ? " strong" : ""}">${icon("users")}${t("consensusOf", { agree: d.agree, total: d.total })}</span>` : "";
        const panel = (m) => `<div class="panel small"><p class="panel-label">${icon(META[m].icon)}${t(m)}</p>${chip(m, s[m].value)}
            <p class="panel-note">${s[m].known ? I18N.note(m, s[m].value) : t("noDataNote")}</p><p class="panel-time">${time(s[m])}</p>${agree(s[m])}</div>`;
        const { rows: trend, sample: trendSample } = App.trend(id);
        return wrap(`${back}<h1 class="page-title">${esc(c.name)}</h1>
            <p class="page-subtitle">${icon("map-pin")}${esc(I18N.area(c))}${c.distance != null ? " · " + t("awayDistance", { d: I18N.distance(c.distance) }) : ""}
                ${c.openHour == null && !c.closed ? "" : `· <b style="color:var(--${c.isOpen ? "green" : "red"}-ink)">${t(c.closed ? "permClosed" : c.isOpen ? "openNow" : "closedNow")}</b>
                ${c.openHour == null ? "" : `(${String(c.openHour).padStart(2, "0")}:00–${String(c.closeHour).padStart(2, "0")}:00)`}`}</p>
            <div class="detail-grid" style="margin-top:16px">
                <div><div class="detail-photo">${cover(c)}<span class="photo-note">${t("photoNote")}</span>${sampleTag(c)}${fav(c)}</div>
                    ${c.sample ? "" : `<a class="photos-link" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.name + " Muğla")}">${icon("map")}${t("googleDirections")}</a>`}</div>
                <div class="panels">
                    ${c.sampled ? `<div class="sample-note">${sampleChip()}<span>${t("sampleNote")}</span></div>` : ""}
                    <div class="panel"><div class="connected"><b>${icon("wifi")}${c.connected}</b><div>${t("connectedLabel")}</div></div><p class="panel-note">${t("connectedNote", { n: App.presenceMin })}</p></div>
                    <div class="panel"><p class="panel-label">${icon("users")}${t("occupancy")}</p><p class="panel-number">${occ.pct != null ? t("percentFull", { n: occ.pct }) : "—"}</p>${track(occ.pct)}
                        <p class="panel-note">${occ.known ? I18N.note("occupancy", occ.value) : t("noDataNote")}</p><p class="panel-time">${time(occ)}</p>${agree(occ)}</div>
                    <div class="panel-row">${["noise", "temperature", "outlets"].map(panel).join("")}</div>
                    ${here ? btn("go", icon("square-pen") + t("updateThisCafe"), "block", `data-to="report"`) : btn("go", t(App.user ? "lockedNotHere" : "lockedNeedLogin"), "block ghost", 'data-to="report"')}
                </div></div>

            ${heading("commentsEyebrow", "commentsTitle")}
            ${canPost() ? `<form class="form-card" style="margin-bottom:12px"><textarea class="field" data-bind="comment" maxlength="280" aria-label="${t("commentSend")}" placeholder="${t(App.commentAsk ? "askPlaceholder" : "commentPlaceholder")}">${esc(App.commentDraft)}</textarea>
                ${checkCard("commentask", App.commentAsk, t("askToggle"), t("askNote"))}${checkCard("commentanon", App.commentAnon, t("anonymous"), t("anonCommentNote"))}
                <div class="row-actions">${btn("comment", t(App.commentAsk ? "askSend" : "commentSend"), "", `data-id="${c.id}"`)}</div></form>`
                : App.user ? "" : btn("signin", t("commentLogin"), "block ghost")}
            <div class="feed" style="margin-top:12px">${comments.length ? comments.map(commentItem).join("") : `<div class="empty-state">${t("noComments")}</div>`}</div>

            ${heading("recentReportsEyebrow", "recentReportsTitle", t("recentReportsDesc", { ttl: TTL_MIN }))}
            <div class="feed">${reports.length ? reports.map((r) => r.hidden ? removed(r) : `<div class="feed-item${App.valid(r) ? "" : " expired"}"><div class="avatar">${esc(initials(r.name))}</div>
                <div class="feed-body"><div class="feed-head"><b>${esc(r.name)}</b>${r.sample ? sampleChip() : ""}<time>${I18N.ago(App.age(r))}</time>${App.valid(r) ? "" : `<span class="status-chip chip-unknown">${t("expired")}</span>`}</div>
                <div class="feed-chips">${chipsOf(r)}</div>${flagBtn("reports", r)}</div></div>`).join("") : `<div class="empty-state">${t("noReportsYet")}</div>`}</div>

            ${heading("trendEyebrow", "trendTitle")}
            <div class="trend">${trendSample ? sampleChip() : ""}${trend.filter((x) => x.pct != null).length < 2 ? `<p class="section-description">${t("trendNoData")}</p>`
                : `<div class="trend-bars">${trend.map((x) => `<div class="trend-col"><div class="trend-bar ${x.pct == null ? "none" : x.pct < 45 ? "" : x.pct < 75 ? "mid" : "high"}" style="height:${x.pct == null ? 4 : x.pct}%"></div><span class="trend-hour">${String(x.hour).padStart(2, "0")}</span></div>`).join("")}</div>`}</div>`);
    },

    /* ---------- bildirim ---------- */
    report() {
        const g = gate(), d = App.draft;
        const q = { occupancy: "howCrowded", noise: "howLoud", temperature: "howTemp", outlets: "howOutlets" };
        const any = METRICS.some((m) => d[m]);
        const open = g.ok ? App.data.comments.filter((x) => x.question && !x.hidden && x.cafeId === App.here.cafeId && App.age(x) < 1440 && x.uid !== App.user.uid).slice(0, 5) : [];
        return wrap(`${eyebrow("reportEyebrow")}<h1 class="page-title">${t("reportTitle")}</h1><p class="page-subtitle">${t("reportSubtitle")}</p>
            <div class="form-card" style="margin-top:16px">${g.html}
            ${g.ok ? METRICS.map((m) => `<div class="form-group"><h3>${icon(META[m].icon)}${t(q[m])}</h3><div class="option-grid">${VALUES[m].map((v) =>
                `<button type="button" class="option${d[m] === v ? " selected" : ""}" aria-pressed="${d[m] === v}" data-act="pick" data-m="${m}" data-v="${v}"><span>${icon(META[m][v][1])}</span>${I18N.value(m, v)}</button>`).join("")}</div></div>`).join("") +
                `${checkCard("anon", d.anon, t("anonymous"), t("anonymousNote"))}
                ${btn("share", t("shareUpdate"), "block", any ? "" : "disabled")}` : ""}</div>
            ${g.ok ? wifiBox() : ""}
            ${open.length ? heading(null, "openQuestions") + `<div class="feed">${open.map(commentItem).join("")}</div>` : ""}
            <div class="form-card" style="margin-top:14px"><h3 style="margin:0 0 6px">${t("privacyTitle")}</h3><p class="section-description" style="margin:0">${t("privacyBody")}</p></div>`);
    },

    /* ---------- profil ---------- */
    profile() {
        const u = App.user;
        const mine = u ? App.data.reports.filter((r) => r.uid === u.uid).slice(0, 20) : [];
        return wrap(`${eyebrow("profileEyebrow")}<h1 class="page-title">${t("profileTitle")}</h1>
            ${u ? `<div class="form-card" style="margin-top:16px"><h3 style="margin:0">${esc(u.name)}</h3><p class="section-description">${esc(u.email)}</p>
                ${u.isAdmin ? `<p><span class="status-chip chip-low">${icon("shield")}${t("adminBadge")}</span></p>` : ""}${btn("signout", t("signOut"), "ghost block")}</div>
                <div class="section-heading"><h2>${t("myReports")}</h2></div><div class="feed">${mine.length ? mine.map((r) => `<div class="feed-item${App.valid(r) ? "" : " expired"}"><div class="feed-body"><div class="feed-head"><b>${esc((App.cafe(r.cafeId) || {}).name || "—")}</b><time>${I18N.ago(App.age(r))}</time></div><div class="feed-chips">${chipsOf(r)}</div></div></div>`).join("") : `<div class="empty-state">${t("noMyReports")}</div>`}</div>`
                : `<div class="form-card" style="margin-top:16px"><p class="section-description" style="margin-top:0">${t("signInNote")}</p>${btn("signin", t("signIn"), "block")}</div>`}
            <div style="margin-top:18px">${checkCard("samplesw", App.samples, t("samplesTitle"), t("samplesToggleNote"))}</div><p class="muted">${t("mapSource")}<br>${t("photoSource")}: ${PHOTO_CREDITS}</p>`);
    },

    /* ---------- yonetici ---------- */
    admin() {
        if (!App.user || !App.user.isAdmin) return wrap(`<h1 class="page-title">${t("adminTitle")}</h1><div class="lock"><div class="lock-icon">${icon("lock")}</div><h3>${t("adminLockedTitle")}</h3><p>${t("adminLockedBody")}</p></div>`);
        const D = App.data, cafes = App.cafes(true), name = (id) => (cafes.find((c) => c.id === id) || { name: "—" }).name;
        const groups = {};
        D.flags.forEach((f) => { (groups[f.targetId] = groups[f.targetId] || []).push(f); });
        const modButtons = (kind, x) => (x.hidden ? btn("restore", t("restore"), "ghost small", `data-kind="${kind}" data-id="${x.id}"`) : btn("hide", t("hide"), "ghost small", `data-kind="${kind}" data-id="${x.id}"`)) +
            (x.uid === App.user.uid ? "" : btn("block", t("block"), "ghost small", `data-uid="${esc(x.uid)}" data-name="${esc(x.name)}"`));
        const body = (kind, x) => kind === "comments" ? `<p class="feed-text">${esc(x.text)}</p>` : `<div class="feed-chips">${chipsOf(x)}</div>`;
        const flagged = Object.entries(groups).map(([id, fs]) => {
            const kind = fs[0].kind, x = (D[kind] || []).find((r) => r.id === id);
            if (!x) return "";
            const others = D.reports.filter((r) => r.cafeId === x.cafeId && r.id !== id && App.valid(r)).slice(0, 4);
            const cafe = cafes.find((c) => c.id === x.cafeId);
            return `<div class="feed-item"><div class="feed-body"><div class="feed-head"><b>${esc(name(x.cafeId))}</b> · ${esc(x.name)}<time>${I18N.ago(App.age(x))}</time></div>${body(kind, x)}
                <p class="muted">${icon("flag")}${t("flaggedTimes", { n: fs.length })}: ${[...new Set(fs.map((f) => t("reason_" + f.reason)))].join(", ")}</p>
                <p class="muted">${others.length ? t("contextOthers", { list: "" }) + "</p>" + others.map((r) => `<div class="feed-chips">${chipsOf(r)}</div>`).join("") + "<p class='muted'>" : t("contextNone") + " "}${t("contextConnected", { n: cafe ? cafe.connected : 0 })}</p>
                <div class="row-actions">${btn("dismiss", t("dismiss"), "small", `data-id="${id}"`)}${modButtons(kind, x)}</div></div></div>`;
        }).join("");
        const f = (k, label, extra = "") => `<label class="${extra.includes("wide") ? "wide" : ""}">${label}<input class="field" data-bind="spot.${k}" value="${esc(App.spotDraft[k] || "")}" ${extra.replace("wide", "")}></label>`;
        return wrap(`${eyebrow("adminEyebrow")}<h1 class="page-title">${t("adminTitle")}</h1><p class="page-subtitle">${t("adminSubtitle")}</p>
            <div class="gate ok" style="margin-top:14px"><span class="gate-icon">${icon("scale")}</span><div>${t("adminRule")}</div></div>
            <div class="stats" style="margin-top:14px">${[[cafes.length, "statSpots"], [D.reports.filter((r) => App.valid(r)).length, "statValid"], [Object.keys(groups).length, "statFlags"], [D.comments.length, "statComments"]].map(([n, k]) => `<div class="stat"><b>${n}</b><small>${t(k)}</small></div>`).join("")}</div>
            ${heading(null, "flaggedTitle")}<div class="feed">${flagged || `<div class="empty-state">${t("noFlags")}</div>`}</div>

            ${heading(null, "spotsTitle", t("spotsDesc"))}${importBtn()}
            <div class="feed">${cafes.map((c) => { const n = D.aps.filter((a) => a.cafeId === c.id).length; return `<div class="feed-item"><div class="feed-body"><div class="feed-head"><b>${kindIcon(c)}${esc(c.name)}</b>${c.sample ? `<span class="status-chip">${t("sampleBadge")}</span>` : ""}${c.closed ? `<span class="status-chip chip-high">${t("permClosed")}</span>` : c.visible === false ? `<span class="status-chip chip-unknown">${t("hidden")}</span>` : ""}</div>
                <p class="muted">${icon("wifi")}${n ? t("apCount", { n }) : t("apNone")}</p>
                <div class="row-actions">${btn("linkwifi", t("linkWifi"), "small", `data-id="${c.id}"`)}${n ? btn("clearwifi", t("clearWifi"), "ghost small", `data-id="${c.id}"`) : ""}
                ${btn("visible", t(c.visible === false ? "publish" : "unpublish"), "ghost small", `data-id="${c.id}" data-v="${c.visible === false ? 1 : 0}"`)}${btn("closed", t(c.closed ? "markOpen" : "markClosed"), "ghost small", `data-id="${c.id}" data-v="${c.closed ? 0 : 1}"`)}</div></div></div>`; }).join("") || `<div class="empty-state">${t("noSpotsYet")}</div>`}</div>

            <form class="form-card" style="margin-top:16px"><h3 style="margin:0 0 10px">${t("addSpot")}</h3><div class="field-grid">
                ${f("name", t("fieldName"), 'wide maxlength="60"')}${f("areaTr", t("fieldArea"), 'wide maxlength="60"')}${f("areaEn", t("fieldAreaEn"), 'wide maxlength="60"')}
                ${f("lat", t("fieldLat"), 'inputmode="decimal"')}${f("lng", t("fieldLng"), 'inputmode="decimal"')}${f("open", t("fieldOpen"), 'inputmode="numeric" placeholder="8"')}${f("close", t("fieldClose"), 'inputmode="numeric" placeholder="23"')}<label>${t("fieldKind")}<select class="field" data-bind="spot.emoji">${Object.entries(KIND_VALUE).map(([k, v]) => `<option value="${v}"${(App.spotDraft.emoji || "☕") === v ? " selected" : ""}>${t("kind_" + k)}</option>`).join("")}</select></label></div>
                <div class="row-actions">${btn("locate", icon("map-pin") + t("useMyLocation"), "ghost")}${btn("addspot", t("addSpotButton"))}</div></form>
            ${cafes.some((c) => c.sample) ? "" : `<div style="margin-top:12px">${btn("samples", t("addSamples"), "ghost block")}</div>`}

            ${heading(null, "recentTitle")}<div class="feed">${D.reports.slice(0, 15).map((r) => `<div class="feed-item${App.valid(r) ? "" : " expired"}"><div class="feed-body"><div class="feed-head"><b>${esc(name(r.cafeId))}</b> · ${esc(r.name)}<time>${I18N.ago(App.age(r))}</time>${r.hidden ? `<span class="status-chip chip-unknown">${t("hidden")}</span>` : ""}</div><div class="feed-chips">${chipsOf(r)}</div><div class="row-actions">${modButtons("reports", r)}</div></div></div>`).join("") || `<div class="empty-state">${t("noReportsYet").replace(/^.*$/, "—")}</div>`}</div>
            ${D.blocked.length ? heading(null, "blockedTitle") + `<div class="feed">${D.blocked.map((b) => `<div class="feed-item"><div class="feed-body"><b>${esc(b.name)}</b><div class="row-actions">${btn("unblock", t("unblock"), "ghost small", `data-uid="${esc(b.id)}"`)}</div></div></div>`).join("")}</div>` : ""}`);
    }
};
