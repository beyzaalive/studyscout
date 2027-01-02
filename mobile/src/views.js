/* ==========================================================
   StudyScout mobil: ekranlar
   ========================================================== */
import L from "./leaflet-global.js";
import "leaflet.heat";
import "leaflet/dist/leaflet.css";
import { I18N } from "./i18n.js";
import { App } from "./app.js";
import { icon } from "./icons.js";
import { thumb, kindOf, KIND_ICON, KIND_VALUE } from "./art.js";
import { TTL_MIN, METRICS, VALUES, tally } from "./core.js";

const t = (k, v) => I18N.t(k, v);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const META = {
    occupancy: { icon: "users", empty: "ok", medium: "mid", full: "bad" },
    noise: { icon: "volume-2", low: "ok", medium: "mid", high: "bad" },
    temperature: { icon: "thermometer", cool: "mid", comfortable: "ok", warm: "mid" },
    outlets: { icon: "plug", yes: "ok", few: "mid", no: "bad" }
};
const FILTERS = ["quiet", "outlets", "empty", "near", "open", "favorite"];
const AREAS = ["all", "campus", "kotekli", "centre"];
const cap = (x) => x[0].toUpperCase() + x.slice(1);
const kindIcon = (c) => icon(KIND_ICON[kindOf(c)]);
/** Renkli nokta + deger: durum her yerde ayni gorunur */
const state = (m, v) => `<span class="state ${META[m][v]}">${esc(I18N.value(m, v))}</span>`;
/** "Yari dolu, Sessiz, Priz var" */
const sentence = (r) => METRICS.filter((m) => r[m]).map((m) => esc(I18N.value(m, r[m]))).join(", ");
const tag = (text, cls = "") => `<span class="tag ${cls}">${text}</span>`;
const initials = (n) => String(n).trim().split(/\s+/).map((w) => w[0] || "").join("").slice(0, 2).toUpperCase() || "?";
const btn = (act, label, cls = "", attrs = "") => `<button type="button" class="button ${cls}" data-act="${act}" data-busy ${attrs}>${label}</button>`;
const heading = (title, desc) => `<h2 class="section">${t(title)}</h2>${desc ? `<p class="lead">${desc}</p>` : ""}`;
const empty = (title, hint) => `<div class="empty"><b>${title}</b>${hint ? `<p>${hint}</p>` : ""}</div>`;
const wrap = (html) => `<div class="view">${html}</div>`;
const canPost = () => App.user && !App.user.isBlocked;

function filtered() {
    const q = App.search.trim().toLocaleLowerCase("tr"), f = App.filter;
    return App.cafes().filter((c) => {
        if (App.area !== "all" && c.area !== App.area) return false;
        if (q && !(c.name + " " + c.areaTr + " " + c.areaEn).toLocaleLowerCase("tr").includes(q)) return false;
        const s = c.status;
        return f === "quiet" ? s.noise.value === "low" : f === "outlets" ? s.outlets.value === "yes"
            : f === "empty" ? s.occupancy.value === "empty" : f === "near" ? c.distance != null && c.distance <= 1500
            : f === "open" ? c.isOpen && c.openHour != null : f === "favorite" ? c.favorite : true;
    });
}

/* Listedeki satir */
function row(c) {
    const s = c.status, o = s.occupancy;
    const extra = ["noise", "outlets"].filter((m) => s[m].known).map((m) => esc(I18N.value(m, s[m].value)));
    return `<button type="button" class="row" data-act="go" data-to="detail" data-id="${c.id}">${thumb(c)}
        <span class="row-body"><span class="row-top"><b>${esc(c.name)}</b>${c.favorite ? icon("star", "filled") : ""}${c.distance != null ? `<i>${I18N.distance(c.distance)}</i>` : ""}</span>
            <span class="row-sub">${esc(I18N.area(c))}${c.isOpen ? "" : ` · <em>${t("closedNow")}</em>`}</span>
            <span class="row-state">${o.known ? state("occupancy", o.value) : s.latest ? "" : `<span class="state none">${t("noReportShort")}</span>`}${extra.length ? `<span class="row-extra">${extra.join(", ")}</span>` : ""}</span>
            ${s.latest ? `<span class="row-time">${I18N.ago(App.age(s.latest))}${c.sampled ? ` · ${t("sampleWord")}` : ""}${c.connected ? ` · ${t("onWifi", { n: c.connected })}` : ""}</span>` : ""}</span></button>`;
}
function bestPick() {
    if (App.filter !== "all" || App.search.trim()) return "";
    const b = App.cafes().filter((c) => c.score > 0 && (App.area === "all" || c.area === App.area)).sort((x, y) => y.score - x.score)[0];
    return b ? `${heading("bestTitle")}<div class="best">${row(b)}</div>` : "";
}

/* Bildirim yapabilir mi, yapamazsa neden? */
function gate() {
    const box = (cls, ic, title, body, action = "") =>
        `<div class="note ${cls}">${icon(ic)}<div><b>${title}</b><p>${body}</p>${action}</div></div>`;
    if (!App.user) return { ok: false, html: box("block", "lock", t("gateLogin"), t("gateLoginBody"), btn("signin", t("signIn"))) };
    const { cafeId, reason, via, options } = App.here, c = cafeId && App.cafe(cafeId);
    if (c && via === "near") return { ok: true, html: box("ok", "map-pin", esc(t("gateNear", { name: c.name })), t("gateNearBody", { ttl: TTL_MIN })) +
        (options.length > 1 ? `<div class="group"><h3>${t("whichSpot")}</h3><div class="chips wraps">${options.map((id) => App.cafe(id)).filter(Boolean).map((o) =>
            `<button type="button" class="chip${o.id === cafeId ? " active" : ""}" aria-pressed="${o.id === cafeId}" data-act="pickhere" data-id="${o.id}">${esc(o.name)}</button>`).join("")}</div></div>` : "") };
    if (c) return { ok: true, html: box("ok", "check", esc(t("gateOk", { name: c.name })), t("gateOkBody2", { ttl: TTL_MIN })) };
    if (App.checking) return { ok: false, html: box("", "map-pin", t("gateChecking"), t("gateCheckingBody")) };
    const known = ["web", "permission", "location_off", "no_wifi", "blocked"].includes(reason);
    const again = reason === "web" || reason === "blocked" ? "" : btn("check", t("checkAgain"), "ghost");
    return { ok: false, html: known ? box("block", "wifi", t("gate_" + reason), t("gate_" + reason + "Body"), again)
        : box("block", "map-pin", t("gateNotHere"), t(App.user.isAdmin ? "gateNotHereAdmin" : "gateNotHereBody"), again) };
}

const flagBtn = (kind, x) => x.sample || (App.user && x.uid === App.user.uid) ? "" : `<button type="button" class="button link" data-act="flag" data-kind="${kind}" data-id="${x.id}">${t("flag")}</button>`;
const toggle = (act, on, title, note) => `<button type="button" class="setting" role="switch" aria-checked="${on}" data-act="${act}"><span><b>${title}</b>${note ? `<small>${note}</small>` : ""}</span><span class="switch"></span></button>`;
/* Sorunun cevaplari; mekandaysan evet / hayir dugmeleri */
function answerBox(x) {
    const n = tally(App.data.answers, x.id), mine = App.user && x.uid === App.user.uid;
    const sum = n.last ? `<p class="answers"><b>${t("yes")} ${n.yes}</b><b>${t("no")} ${n.no}</b><span>${t("lastAnswer", { time: I18N.ago(App.age({ createdAt: n.last })) })}</span></p>`
        : `<p class="small">${t("noAnswers")}</p>`;
    const ask = mine || !canPost() ? "" : App.isHere(x.cafeId)
        ? `<div class="actions">${[["yes", "thumbs-up"], ["no", "thumbs-down"]].map(([v, i]) => btn("answer", icon(i) + t(v), "ghost small", `data-id="${x.id}" data-cafe="${x.cafeId}" data-v="${v}"`)).join("")}</div>`
        : `<p class="small">${t("onlyThereAnswers")}</p>`;
    return sum + ask;
}
const commentItem = (x) => x.hidden ? removed(x) : `<div class="item"><div><div class="item-head"><b>${esc(x.name)}</b>${x.question ? tag(t("askTag")) : ""}<time>${I18N.ago(App.age(x))}</time></div><p class="item-text">${esc(x.text)}</p>${x.question ? answerBox(x) : ""}
    ${App.user && x.uid === App.user.uid ? `<button type="button" class="button link" data-act="delcomment" data-id="${x.id}">${t("delete")}</button>` : flagBtn("comments", x)}</div></div>`;
const reportItem = (r, who, foot = "") => `<div class="item${App.valid(r) ? "" : " expired"}"><div><div class="item-head"><b>${who}</b>${r.sample ? tag(t("sampleBadge")) : ""}${r.hidden ? tag(t("hidden")) : ""}<time>${I18N.ago(App.age(r))}${App.valid(r) ? "" : " · " + t("expired")}</time></div><p class="item-text">${sentence(r)}</p>${foot}</div></div>`;
const removed = (x) => `<div class="item removed"><div>${icon("ban")}${t("hiddenByAdmin", { reason: t("reason_" + ((x.moderation || {}).reason || "spam")) })} · ${I18N.ago(App.age(x))}</div></div>`;

let bigMap = null, mini = null, miniKey = "";
const HEAT_FULL = 10;       // bu kadar bagli kisi = en sicak renk
const LABEL_ZOOM = 17;      // adlar bu yakinliktan itibaren yazilir, yoksa ust uste biner
const PIN = { empty: "var(--ok)", medium: "var(--mid)", full: "var(--bad)" };
const PIN_ZOOM = 15;        // daha uzakta igne yerine nokta

/* small: sayfa icindeki kucuk harita, surukleme kapali. only: tek mekani ortala */
function makeMap(el, small, only) {
    const map = L.map(el, { zoomControl: false, attributionControl: true, ...(small ? { dragging: false, touchZoom: false, scrollWheelZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false } : {}) });
    map.attributionControl.setPrefix(false);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(map);
    if (!small) L.control.zoom({ position: "topright" }).addTo(map);
    const layer = L.layerGroup().addTo(map);
    const labels = () => { const z = map.getZoom(); el.classList.toggle("show-labels", !only && (z >= LABEL_ZOOM || App.cafes().length <= 6)); el.classList.toggle("dots", z < PIN_ZOOM); };
    map.on("zoomend", labels);
    let framed = "";
    const frame = () => {
        if (only) { if (!framed) { const c = App.cafe(only); map.setView([c.lat, c.lng], 16, { animate: false }); framed = "one"; } return; }
        const cafes = App.cafes(), p = App.position;
        const near = p && cafes.some((c) => c.distance < 3000);
        const key = near ? "me" : cafes.length ? "all" : "none";
        if (framed === key || framed === "me") return;      // kullanici haritayi gezerken geri cekme
        framed = key;
        if (near) map.setView([p.lat, p.lng], 15, { animate: false });
        else if (cafes.length) map.fitBounds((cafes.some((c) => c.area === "kotekli") ? cafes.filter((c) => c.area !== "centre") : cafes).map((c) => [c.lat, c.lng]), { padding: small ? [16, 16] : [40, 40], maxZoom: 16, animate: false });
        else map.setView(p ? [p.lat, p.lng] : [37.2153, 28.3636], 14, { animate: false });
    };
    frame();
    const heat = L.heatLayer([], { radius: 55, blur: 35, minOpacity: 0.35, max: 1, maxZoom: 1, gradient: { 0.2: "#6fb583", 0.55: "#e3b34a", 0.9: "#be4536" } }).addTo(map);
    return { el, map, destroy() { L.Util.cancelAnimFrame(heat._frame); map.remove(); }, update() {
        frame(); labels();
        const cafes = App.cafes();
        heat.setLatLngs(cafes.filter((c) => c.connected).map((c) => [c.lat, c.lng, Math.min(1, 0.15 + c.connected / HEAT_FULL)]));
        layer.clearLayers();
        if (App.position) {
            const me = [App.position.lat, App.position.lng];
            L.circle(me, { radius: 120, color: "#2F6FDE", weight: 1, fillColor: "#2F6FDE", fillOpacity: 0.08, interactive: false }).addTo(layer);
            L.marker(me, { interactive: false, icon: L.divIcon({ className: "", iconSize: [18, 18], html: '<div class="me-dot"></div>' }) }).addTo(layer);
        }
        cafes.filter((c) => !only || c.id === only).forEach((c) => {
            L.marker([c.lat, c.lng], { alt: c.name, title: c.name, zIndexOffset: c.connected * 100, icon: L.divIcon({ className: "", iconSize: [0, 0],
                html: `<div class="spot-pin" style="--pin:${PIN[c.status.occupancy.value] || "var(--ink-3)"}"><i><b>${kindIcon(c)}</b></i>${c.connected ? `<em>${c.connected}</em>` : ""}<small>${esc(c.name)}</small></div>` }) })
                .on("click", () => { if (!only) App.go("detail", { id: c.id }); }).addTo(layer);
        });
    } };
}
const legend = () => `<div class="legend">${[["ok", "legendEmpty"], ["mid", "legendMedium"], ["bad", "legendFull"]].map(([c, k]) => `<span class="state ${c}">${t(k)}</span>`).join("")}</div>`;
const importBtn = () => { const n = App.user && App.user.isAdmin && App.loaded ? App.missingCafes().length : 0;
    return n ? `<div class="note">${icon("plus")}<div><b>${t("importCafes", { n })}</b><p>${t("importNote")}</p>${btn("importcafes", t("importAll"))}</div></div>` : ""; };
/* Yonetici, mekan sayfasindan da Wi-Fi kaydedebilir */
function wifiBox(c) {
    if (!App.user || !App.user.isAdmin) return "";
    const n = App.data.aps.filter((a) => a.cafeId === c.id).length;
    return `<div class="note">${icon("wifi")}<div><b>${n ? t("apCount", { n }) : t("apNone")}</b><p>${t("linkWifiHint")}</p>${btn("linkwifi", t("linkWifi"), "ghost", `data-id="${c.id}"`)}</div></div>`;
}

export const Views = {
    esc,

    chrome() {
        const c = App.view === "detail" && App.cafe(App.params.id);
        const title = { map: "mapTitle", report: "reportTitle", admin: "adminTitle", profile: "profileTitle" }[App.view];
        document.getElementById("topbar").innerHTML = App.view === "home" ? `<h1 class="brand">StudyScout</h1>`
            : App.view === "detail" ? `<button type="button" class="icon-button" data-act="back" aria-label="${t("back")}">${icon("arrow-left")}</button><span class="grow"></span>${c ? `<button type="button" class="icon-button" data-act="fav" data-id="${c.id}" aria-pressed="${c.favorite}" aria-label="${t(c.favorite ? "removeFromFavorites" : "addToFavorites")}">${icon("star", c.favorite ? "filled" : "")}</button>` : ""}`
            : `<h1>${t(title)}</h1>`;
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
        if (!App.loaded) return empty(App.error ? t("loadError") : t("loading"));
        if (!App.cafes().length) return empty(t("noSpotsYet"), t("noSpotsYetHint"));
        if (!rows.length) return empty(t("noResults"), t("noResultsHint"));
        return `${bestPick()}<h2 class="section">${t("spotCount", { n: rows.length })}</h2>${rows.some((c) => c.sampled) ? `<p class="lead">${t("samplesLine")}</p>` : ""}<div class="rows">${rows.map(row).join("")}</div>`;
    },
    home: () => wrap(`<form class="search">${icon("search")}<input type="search" data-bind="search" aria-label="${t("search")}" placeholder="${t("searchPlaceholder")}" value="${esc(App.search)}"></form>
        <div class="tabs">${AREAS.map((a) => `<button type="button" aria-pressed="${App.area === a}" data-act="area" data-v="${a}">${t("area" + cap(a))}</button>`).join("")}</div>
        <div class="chips filter-chips">${FILTERS.map((f) => `<button type="button" class="chip" aria-pressed="${App.filter === f}" data-act="filter" data-v="${f}">${t("filter" + cap(f))}</button>`).join("")}</div>
        ${importBtn()}<div class="map-card"><div id="mini-map" data-key="home"></div>${btn("go", t("openBigMap"), "ghost small", 'data-to="map"')}</div>
        <div id="results">${Views.results()}</div>`),

    /* ---------- isi haritasi ---------- */
    map: () => `<div class="map-view"><div id="map"></div><div class="map-foot"><p>${t("mapDesc")}</p>${legend()}<p id="map-note"></p></div></div>`,
    mapMount() { bigMap = makeMap(document.getElementById("map"), false); Views.mapUpdate(); },
    mapUpdate() {
        bigMap.update();
        document.getElementById("map-note").textContent = App.cafes().some((c) => c.connected) ? "" : t("noConnected");
    },
    mapDestroy() { if (bigMap) { bigMap.destroy(); bigMap = null; } },

    /* Sayfa her yenilendiginde ayni harita yerine geri konur, bastan kurulmaz. */
    miniMapMount() {
        const slot = document.getElementById("mini-map"), key = slot ? slot.dataset.key : "";
        if (mini && key !== miniKey) { mini.destroy(); mini = null; }
        miniKey = key;
        if (!slot) return;
        if (mini) { slot.replaceWith(mini.el); mini.map.invalidateSize(false); }
        else mini = makeMap(slot, true, key === "home" ? null : key);
        mini.update();
    },

    /* ---------- detay ---------- */
    detail({ id }) {
        const c = App.cafe(id);
        if (!c) return wrap(empty(t("loading")));
        const s = c.status;
        const reports = App.reportsOf(id).slice(0, 8);
        const comments = App.data.comments.filter((x) => x.cafeId === id);
        const hours = c.openHour == null ? "" : ` · ${String(c.openHour).padStart(2, "0")}:00–${String(c.closeHour).padStart(2, "0")}:00`;
        const line = (m) => { const d = s[m], pct = m === "occupancy" && d.pct != null ? t("percentFull", { n: d.pct }) + " · " : "";
            return `<div class="fact">${icon(META[m].icon)}<div><b>${t(m)}</b><small>${d.known ? pct + I18N.ago(d.ageMin) + (d.total > 1 ? " · " + t("agreeShort", { agree: d.agree, total: d.total }) : "") : t("noDataNote")}</small></div>${d.known ? state(m, d.value) : `<span class="state none">${t("noData")}</span>`}</div>`; };
        const { rows: trend, sample: trendSample } = App.trend(id);
        const place = encodeURIComponent(c.name.replace(/ \(.*\)$/, "") + " " + (c.area === "centre" ? "" : "Kötekli ") + "Muğla");
        const link = (href, ic, k) => `<a class="button ghost" target="_blank" rel="noopener" href="${href}">${icon(ic)}${t(k)}</a>`;
        return wrap(`<div class="place-map"><div id="mini-map" data-key="${c.id}"></div></div>
            <div class="place"><h1>${esc(c.name)}</h1>
            <p>${esc(I18N.area(c))}${c.distance != null ? " · " + I18N.distance(c.distance) : ""}</p>
            <p>${c.openHour == null && !c.closed ? t("hoursUnknown") : `<span class="${c.isOpen ? "is-open" : "is-closed"}">${t(c.closed ? "permClosed" : c.isOpen ? "openNow" : "closedNow")}</span>${hours}`}</p></div>
            ${c.sample ? "" : `<div class="pair">${link(`https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}`, "map-pin", "directions")}${link(`https://www.google.com/maps/search/?api=1&query=${place}`, "external-link", "photos")}</div>`}

            ${heading("nowTitle", c.sampled ? t("sampleNote") : "")}
            <div class="facts">${METRICS.map(line).join("")}
                <div class="fact">${icon("wifi")}<div><b>${t("connectedShort")}</b><small>${t("connectedNote", { n: App.presenceMin })}</small></div><span class="count">${c.connected}</span></div></div>
            ${btn("go", t(!App.user ? "lockedNeedLogin" : "updateThisCafe"), "block", 'data-to="report"')}
            ${wifiBox(c)}

            ${heading("trendTitle", trendSample ? t("sampleChart") : "")}
            ${trend.filter((x) => x.pct != null).length < 2 ? `<p class="lead">${t("trendNoData")}</p>`
                : `<div class="trend">${trend.map((x) => `<div><i class="${x.pct == null ? "none" : x.hour === new Date().getHours() ? "now" : ""}" style="height:${x.pct == null ? 3 : x.pct}%"></i><small>${x.hour % 3 === 0 ? String(x.hour).padStart(2, "0") : ""}</small></div>`).join("")}</div>`}

            ${heading("commentsTitle")}
            ${canPost() ? `<form class="compose"><textarea class="field" data-bind="comment" maxlength="280" aria-label="${t("commentSend")}" placeholder="${t(App.commentAsk ? "askPlaceholder" : "commentPlaceholder")}">${esc(App.commentDraft)}</textarea>
                ${toggle("commentask", App.commentAsk, t("askToggle"), t("askNote"))}${toggle("commentanon", App.commentAnon, t("anonymous"), t("anonCommentNote"))}
                ${btn("comment", t(App.commentAsk ? "askSend" : "commentSend"), "", `data-id="${c.id}"`)}</form>`
                : App.user ? "" : btn("signin", t("commentLogin"), "block ghost")}
            <div class="feed">${comments.length ? comments.map(commentItem).join("") : `<p class="lead">${t("noComments")}</p>`}</div>

            ${heading("recentReportsTitle")}
            <div class="feed">${reports.length ? reports.map((r) => r.hidden ? removed(r) : reportItem(r, `${esc(r.name)}`, flagBtn("reports", r))).join("") : `<p class="lead">${t("noReportsYet")}</p>`}</div>`);
    },

    /* ---------- bildirim ---------- */
    report() {
        const g = gate(), d = App.draft;
        const q = { occupancy: "howCrowded", noise: "howLoud", temperature: "howTemp", outlets: "howOutlets" };
        const any = METRICS.some((m) => d[m]);
        const open = g.ok ? App.data.comments.filter((x) => x.question && !x.hidden && x.cafeId === App.here.cafeId && App.age(x) < 1440 && x.uid !== App.user.uid).slice(0, 5) : [];
        return wrap(`${g.html}
            ${g.ok ? METRICS.map((m) => `<div class="group"><h3>${t(q[m])}</h3><div class="options">${VALUES[m].map((v) =>
                `<button type="button" aria-pressed="${d[m] === v}" data-act="pick" data-m="${m}" data-v="${v}">${I18N.value(m, v)}</button>`).join("")}</div></div>`).join("") +
                `${toggle("anon", d.anon, t("anonymous"), t("anonymousNote"))}
                ${btn("share", t("shareUpdate"), "block", any ? "" : "disabled")}` : ""}
            ${open.length ? heading("openQuestions") + `<div class="feed">${open.map(commentItem).join("")}</div>` : ""}
            <div class="fine"><b>${t("privacyTitle")}</b><p>${t("privacyBody")}</p></div>`);
    },

    /* ---------- profil ---------- */
    profile() {
        const u = App.user;
        const mine = u ? App.data.reports.filter((r) => r.uid === u.uid).slice(0, 20) : [];
        return wrap(`${u ? `<div class="me"><span class="avatar">${esc(initials(u.name))}</span><div><b>${esc(u.name)}</b><p>${esc(u.email)}</p></div>${u.isAdmin ? tag(t("adminBadge")) : ""}</div>`
                : `<div class="signin"><p>${t("signInNote")}</p>${btn("signin", t("signIn"), "block")}</div>`}
            ${heading("settingsTitle")}
            <div class="settings"><div class="setting"><span><b>${t("language")}</b></span><div class="options two">${[["tr", "Türkçe"], ["en", "English"]].map(([l, n]) => `<button type="button" data-act="lang" data-v="${l}" aria-pressed="${App.lang === l}">${n}</button>`).join("")}</div></div>
                ${toggle("theme", App.theme === "dark", t("darkTheme"))}${toggle("samplesw", App.samples, t("samplesTitle"), t("samplesToggleNote"))}</div>
            ${u ? `${heading("myReports")}<div class="feed">${mine.length ? mine.map((r) => reportItem(r, esc((App.cafe(r.cafeId) || {}).name || ""))).join("") : `<p class="lead">${t("noMyReports")}</p>`}</div>${btn("signout", t("signOut"), "ghost block")}` : ""}
            <p class="fine">${t("mapSource")}</p>`);
    },

    /* ---------- yonetici ---------- */
    admin() {
        if (!App.user || !App.user.isAdmin) return wrap(empty(t("adminLockedTitle"), t("adminLockedBody")));
        const D = App.data, cafes = App.cafes(true), name = (id) => (cafes.find((c) => c.id === id) || { name: "—" }).name;
        const groups = {};
        D.flags.forEach((f) => { (groups[f.targetId] = groups[f.targetId] || []).push(f); });
        const modButtons = (kind, x) => (x.hidden ? btn("restore", t("restore"), "ghost small", `data-kind="${kind}" data-id="${x.id}"`) : btn("hide", t("hide"), "ghost small", `data-kind="${kind}" data-id="${x.id}"`)) +
            (x.uid === App.user.uid ? "" : btn("block", t("block"), "ghost small", `data-uid="${esc(x.uid)}" data-name="${esc(x.name)}"`));
        const body = (kind, x) => kind === "comments" ? `<p class="item-text">${esc(x.text)}</p>` : `<p class="item-text">${sentence(x)}</p>`;
        const flagged = Object.entries(groups).map(([id, fs]) => {
            const kind = fs[0].kind, x = (D[kind] || []).find((r) => r.id === id);
            if (!x) return "";
            const others = D.reports.filter((r) => r.cafeId === x.cafeId && r.id !== id && App.valid(r)).slice(0, 4);
            const cafe = cafes.find((c) => c.id === x.cafeId);
            return `<div class="item"><div><div class="item-head"><b>${esc(name(x.cafeId))}</b><span>${esc(x.name)}</span><time>${I18N.ago(App.age(x))}</time></div>${body(kind, x)}
                <p class="small">${t("flaggedTimes", { n: fs.length })}: ${[...new Set(fs.map((f) => t("reason_" + f.reason)))].join(", ")}</p>
                <p class="small">${others.length ? t("contextOthers", { list: "" }) + "</p>" + others.map((r) => `<p class="small">${sentence(r)}</p>`).join("") + "<p class='small'>" : t("contextNone") + " "}${t("contextConnected", { n: cafe ? cafe.connected : 0 })}</p>
                <div class="actions">${btn("dismiss", t("dismiss"), "small", `data-id="${id}"`)}${modButtons(kind, x)}</div></div></div>`;
        }).join("");
        const f = (k, label, extra = "") => `<label class="${extra.includes("wide") ? "wide" : ""}">${label}<input class="field" data-bind="spot.${k}" value="${esc(App.spotDraft[k] || "")}" ${extra.replace("wide", "")}></label>`;
        return wrap(`<p class="lead">${t("adminRule")}</p>
            <div class="stats">${[[cafes.length, "statSpots"], [D.reports.filter((r) => App.valid(r)).length, "statValid"], [Object.keys(groups).length, "statFlags"], [D.comments.length, "statComments"]].map(([n, k]) => `<div><b>${n}</b><small>${t(k)}</small></div>`).join("")}</div>
            ${importBtn()}${heading("flaggedTitle")}<div class="feed">${flagged || `<p class="lead">${t("noFlags")}</p>`}</div>

            ${heading("spotsTitle", t("spotsDesc"))}
            <div class="feed">${cafes.map((c) => { const n = D.aps.filter((a) => a.cafeId === c.id).length; return `<div class="item"><div><div class="item-head"><b>${esc(c.name)}</b>${c.sample ? tag(t("sampleBadge")) : ""}${c.closed ? tag(t("permClosed")) : c.visible === false ? tag(t("hidden")) : ""}</div>
                <p class="small">${n ? t("apCount", { n }) : t("apNone")}</p>
                <div class="actions">${btn("linkwifi", t("linkWifi"), "ghost small", `data-id="${c.id}"`)}${n ? btn("clearwifi", t("clearWifi"), "ghost small", `data-id="${c.id}"`) : ""}
                ${btn("visible", t(c.visible === false ? "publish" : "unpublish"), "ghost small", `data-id="${c.id}" data-v="${c.visible === false ? 1 : 0}"`)}${btn("closed", t(c.closed ? "markOpen" : "markClosed"), "ghost small", `data-id="${c.id}" data-v="${c.closed ? 0 : 1}"`)}</div></div></div>`; }).join("") || `<p class="lead">${t("noSpotsYet")}</p>`}</div>

            ${heading("addSpot")}<form class="field-grid">
                ${f("name", t("fieldName"), 'wide maxlength="60"')}${f("areaTr", t("fieldArea"), 'wide maxlength="60"')}${f("areaEn", t("fieldAreaEn"), 'wide maxlength="60"')}
                ${f("lat", t("fieldLat"), 'inputmode="decimal"')}${f("lng", t("fieldLng"), 'inputmode="decimal"')}${f("open", t("fieldOpen"), 'inputmode="numeric" placeholder="8"')}${f("close", t("fieldClose"), 'inputmode="numeric" placeholder="23"')}<label>${t("fieldKind")}<select class="field" data-bind="spot.emoji">${Object.entries(KIND_VALUE).map(([k, v]) => `<option value="${v}"${(App.spotDraft.emoji || "☕") === v ? " selected" : ""}>${t("kind_" + k)}</option>`).join("")}</select></label>
                <div class="actions wide">${btn("locate", t("useMyLocation"), "ghost")}${btn("addspot", t("addSpotButton"))}</div></form>
            ${cafes.some((c) => c.sample) ? "" : btn("samples", t("addSamples"), "ghost block")}

            ${heading("recentTitle")}<div class="feed">${D.reports.slice(0, 15).map((r) => reportItem(r, `${esc(name(r.cafeId))} · ${esc(r.name)}`, `<div class="actions">${modButtons("reports", r)}</div>`)).join("") || `<p class="lead">${t("noReportsYet")}</p>`}</div>
            ${D.blocked.length ? heading("blockedTitle") + `<div class="feed">${D.blocked.map((b) => `<div class="item"><div><b>${esc(b.name)}</b><div class="actions">${btn("unblock", t("unblock"), "ghost small", `data-uid="${esc(b.id)}"`)}</div></div></div>`).join("")}</div>` : ""}`);
    }
};
