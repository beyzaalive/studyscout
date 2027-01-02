/* ==========================================================
   StudyScout mobil: uygulama cekirdegi
   ========================================================== */
import { I18N } from "./i18n.js";
import { buildCafes, trendOf, isValid, ageMin, nearbyCafes, withSamples, sampleTrend, PRESENCE_MIN } from "./core.js";
import { currentWifi, currentPosition, barsFor } from "./native.js";
import { Views } from "./views.js";
import { MUGLA_CAFES } from "./mugla-cafes.js";
import { store as memory } from "./store-memory.js";
import { store as firebase } from "./store-firebase.js";

const store = new URLSearchParams(location.search).get("demo") === "1" ? memory : firebase;

/* Tercihler sadece bu telefonda durur */
const prefs = {
    get(k, d) { try { const v = localStorage.getItem("ss_" + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem("ss_" + k, JSON.stringify(v)); } catch { /* onemli degil */ } }
};

export const App = {
    store,
    data: { cafes: [], reports: [], comments: [], presence: [], answers: [], flags: [], blocked: [], aps: [] },
    loaded: false, error: false,
    user: null, position: null,
    // Bulunulan mekan. via: wifi | near (konum). options: konuma gore olabilecek mekanlar
    here: { cafeId: null, reason: null, via: null, options: [] }, checking: false,
    lang: prefs.get("lang", "tr"), theme: prefs.get("theme", "light"),
    favorites: prefs.get("favs", []), samples: prefs.get("samples", true),
    view: "home", params: {}, filter: "all", search: "",
    trail: [],                                            // geri tusu icin gezilen sayfalar
    draft: null, commentDraft: "", commentAnon: false, commentAsk: false, spotDraft: {},
    dirty: false,

    boot() {
        I18N.setLang(this.lang);
        document.documentElement.lang = this.lang;
        document.documentElement.dataset.theme = this.theme;
        barsFor(this.theme);
        this.resetDraft();
        this.watch();
        store.onUser((u) => {
            this.user = u;
            if (this._stopAdmin) { this._stopAdmin(); this._stopAdmin = null; }
            if (u && u.isAdmin) this._stopAdmin = store.watchAdmin((k, v) => { this.data[k] = v; this.changed(); }, console.error);
            if (!u) this.here = { cafeId: null, reason: null, via: null, options: [] };
            else this.checkHere(false);
            this.changed(true);
        });
        currentPosition().then((p) => { this.position = p; this.changed(); });

        setInterval(() => this.changed(), 30000);              // "5 dk once" canli kalsin
        setInterval(() => { if (!document.hidden) this.checkHere(false); }, 180000);
        document.addEventListener("visibilitychange", () => { if (!document.hidden) this.checkHere(false); });
        window.addEventListener("online", () => this.notice());
        window.addEventListener("offline", () => this.notice());
        document.addEventListener("focusout", () => setTimeout(() => { if (this.dirty) this.changed(); }, 150));
        // Parmak haritadayken ekrani yenileme: yakinlastirma yarida kalmasin
        document.addEventListener("touchstart", (e) => { this.touching = !!e.target.closest(".leaflet-container"); }, { passive: true });
        const lift = (e) => { if (e.touches.length) return; this.touching = false; setTimeout(() => { if (this.dirty && !this.touching) this.changed(); }, 400); };
        document.addEventListener("touchend", lift); document.addEventListener("touchcancel", lift);
        document.addEventListener("click", (e) => this.onClick(e));
        document.addEventListener("input", (e) => this.onInput(e));
        document.addEventListener("change", (e) => this.onInput(e));
        document.addEventListener("submit", (e) => { e.preventDefault(); document.activeElement.blur(); });
        this.render();
    },

    watch() {
        if (this._stop) this._stop();
        this.error = false;
        const got = new Set();
        this._stop = store.watch((k, v) => {
            this.data[k] = v; got.add(k);
            if (got.has("cafes") && got.has("reports")) this.loaded = true;
            this.changed();
        }, (e) => { console.error("data", e); this.error = true; this.changed(); });
    },

    /* ---- hesaplanan veriler ---- */
    cafes(all) {
        const list = buildCafes({ ...this.data, reports: this.reports() }, this.position, this.favorites, Date.now());
        return all ? list : list.filter((c) => c.visible !== false && !c.closed);
    },
    /** Hazir listeden henuz eklenmemis olanlar */
    missingCafes() { return MUGLA_CAFES.filter((m) => !this.data.cafes.some((c) => c.id === m.id)); },
    cafe(id) { return this.cafes(true).find((c) => c.id === id); },
    /** Ekranda gosterilen bildirimler: gercekler + (aciksa) ornekler. data.reports hep gercektir. */
    reports() { return this.samples ? withSamples(this.data.cafes, this.data.reports, Date.now()) : this.data.reports; },
    reportsOf(id) { return this.reports().filter((r) => r.cafeId === id).sort((a, b) => b.createdAt - a.createdAt); },
    trend(id) {
        const real = trendOf(this.data.reports.filter((r) => r.cafeId === id));
        if (!this.samples || real.filter((x) => x.pct != null).length >= 2) return { rows: real, sample: false };
        return { rows: sampleTrend(id, Date.now()), sample: true };
    },
    valid(r) { return isValid(r, Date.now()); },
    age(x) { return ageMin(x, Date.now()); },
    presenceMin: PRESENCE_MIN,

    /* ---- mekanda miyim? ---- */
    async checkHere(ask) {
        if (!this.user) return;
        const none = (reason) => ({ cafeId: null, reason, via: null, options: [] });
        if (this.user.isBlocked) { this.here = none("blocked"); return this.changed(); }
        if (ask) { this.checking = true; this.changed(); }
        const old = this.here;
        const w = !store.demo ? await currentWifi(ask) : store.fakeWifi ? { ok: true, bssid: store.fakeWifi } : { ok: false, reason: "no_wifi" };
        let next = none(w.ok ? "not_listed" : w.reason);
        if (w.ok) {
            try {
                const id = await store.checkIn(w.bssid);
                if (id) next = { cafeId: id, reason: null, via: "wifi", options: [] };
            } catch (e) { console.error("checkin", e); }
        }
        if (!next.cafeId && w.reason !== "permission" && w.reason !== "location_off") {      // Wi-Fi olmadi: konuma bak
            const p = store.demo ? store.fakePosition : await currentPosition();
            if (p) this.position = p;
            const options = nearbyCafes(this.data.cafes, p).map((c) => c.id);
            if (options.length) next = { cafeId: options.includes(old.cafeId) ? old.cafeId : options[0], reason: null, via: "near", options };
        }
        if (!this.user) { this.checking = false; return; }      // bu arada cikis yapildi
        this.here = next; this.checking = false;
        if (old.via === "wifi" && next.via !== "wifi") store.leave().catch(() => {});
        // Baska mekana gecildiyse eski mekan icin yapilan secimler gecersiz
        if (next.cafeId && this.draft.cafeId !== next.cafeId) this.resetDraft();
        this.changed();
    },
    isHere(id) { return !!id && (this.here.cafeId === id || this.here.options.includes(id)); },
    /** Konumla dogrulandiysa kaydi gonderim aninda yaz (Wi-Fi'da checkIn zaten yazdi). */
    async confirmHere(id) { if (this.here.via === "near") await store.checkInNear(id, this.position); },

    /* ---- ekran ---- */
    resetDraft() { this.draft = { cafeId: this.here.cafeId, anon: false }; },

    /** replace: bulunulan sayfa geri listesine girmesin (or. gonderilmis form) */
    go(view, params, replace) {
        const p = params || {};
        if (view === "home") this.trail = [];                 // ana sayfa en basta
        else if (!replace && (view !== this.view || p.id !== this.params.id))
            this.trail.push({ view: this.view, params: this.params, top: document.getElementById("viewport").scrollTop });
        this.show(view, p, 0);
        if (view === "report" && this.user) this.checkHere(true);
    },
    show(view, params, top) {
        this.view = view; this.params = params;
        this.commentDraft = ""; this.commentAnon = false; this.commentAsk = false;
        this.render();
        document.getElementById("viewport").scrollTop = top;
    },
    /** Telefonun geri tusu ve ekrandaki geri oku. false: uygulamadan cikilabilir. (MainActivity cagirir) */
    back() {
        if (!document.getElementById("sheet").hidden) { this.closeSheet(null); return true; }
        const last = this.trail.pop();
        if (last) { this.show(last.view, last.params, last.top); return true; }
        if (this.view !== "home") { this.go("home"); return true; }
        if (this.search || this.filter !== "all") {
            this.search = ""; this.filter = "all"; this.render(); return true;
        }
        if (Date.now() - (this._exitAt || 0) < 2500) { this._exitAt = 0; return false; }
        this._exitAt = Date.now(); this.toast(I18N.t("backAgain"));
        return true;
    },

    /** Veri degisti: kullanici yazi yazarken ekrani altindan cekme. */
    changed(force) {
        const a = document.activeElement;
        if (!force && (this.touching || (a && a.matches("input, textarea, select")))) { this.dirty = true; return; }
        this.render();
    },

    render() {
        this.dirty = false;
        const host = document.getElementById("viewport");
        const top = host.scrollTop;
        const chips = host.querySelector(".filter-chips"), left = chips ? chips.scrollLeft : 0;
        if (this.view === "map" && host.querySelector("#map")) Views.mapUpdate();   // haritayi bastan kurma
        else {
            Views.mapDestroy();
            if (this.view !== "home") Views.homeMapDestroy();
            host.innerHTML = Views[this.view](this.params);
            if (this.view === "map") Views.mapMount();
            if (this.view === "home") Views.homeMapMount();
        }
        host.scrollTop = top;
        const c2 = host.querySelector(".filter-chips");
        if (c2) c2.scrollLeft = left;
        Views.chrome();
        this.notice();
    },

    notice() {
        const n = document.getElementById("notice");
        const key = store.demo ? "demoBanner" : this.error ? "loadError" : !navigator.onLine ? "offline" : null;
        n.hidden = !key;
        if (key) n.innerHTML = I18N.t(key) + (key === "loadError" ? `<button data-act="retry">${I18N.t("retry")}</button>` : "");
    },

    toast(message) {
        let node = document.querySelector(".toast");
        if (!node) {
            node = document.createElement("div");
            node.className = "toast"; node.setAttribute("role", "status");
            document.body.appendChild(node);
        }
        node.textContent = message;
        void node.offsetWidth;
        node.classList.add("show");
        clearTimeout(node._t);
        node._t = setTimeout(() => node.classList.remove("show"), 3200);
    },

    /** Alttan acilan secim. Secilen degeri, vazgecilirse null dondurur. */
    ask(title, options) {
        return new Promise((resolve) => {
            this._sheet = resolve;
            const s = document.getElementById("sheet");
            s.innerHTML = Views.sheet(title, options);
            s.hidden = false;
            s.querySelector("button").focus();
        });
    },
    closeSheet(v) {
        document.getElementById("sheet").hidden = true;
        const r = this._sheet; this._sheet = null;
        if (r) r(v);
    },
    confirm(title, yes) { return this.ask(title, [["yes", yes, true]]); },
    askReason(title) { return this.ask(title, ["spam", "abuse", "false"].map((r) => [r, I18N.t("reason_" + r)])); },

    /** Bir islemi calistirir; olmazsa nedenini soyler. */
    async run(fn, okKey) {
        try { await fn(); if (okKey) this.toast(I18N.t(okKey)); return true; }
        catch (e) {
            console.error(e);
            this.toast(I18N.t(e && e.code === "permission-denied" ? "toastDenied" : "toastFailed"));
            return false;
        }
    },

    displayName() {
        const p = this.user.name.trim().split(/\s+/);
        return (p.length > 1 ? p[0] + " " + p[p.length - 1][0] + "." : p[0]).slice(0, 60);
    },

    /* ---- olaylar ---- */
    onInput(e) {
        const el = e.target, k = el.dataset.bind;
        if (!k) return;
        if (k === "search") {
            this.search = el.value;
            document.getElementById("results").innerHTML = Views.results();
        } else if (k === "comment") this.commentDraft = el.value;
        else if (k.startsWith("spot.")) this.spotDraft[k.slice(5)] = el.value;
    },

    async onClick(e) {
        if (e.target.id === "sheet") return this.closeSheet(null);
        const b = e.target.closest("[data-act]");
        if (!b || b.disabled) return;
        const fn = this.actions[b.dataset.act];
        if (!fn) return;
        if (b.tagName === "BUTTON" && b.dataset.busy !== undefined) b.disabled = true;
        try { await fn.call(this, b.dataset, b); } finally { if (b.isConnected) b.disabled = false; }
    },

    actions: {
        sheet(d) { this.closeSheet(d.v || null); },
        go(d) { this.go(d.to, { id: d.id }); },
        retry() { this.watch(); this.render(); },
        back() { this.back(); },
        filter(d) { this.filter = d.v; this.render(); },
        fav(d) {
            const on = !this.favorites.includes(d.id);
            this.favorites = on ? this.favorites.concat(d.id) : this.favorites.filter((x) => x !== d.id);
            prefs.set("favs", this.favorites);
            this.toast(I18N.t(on ? "toastFavAdded" : "toastFavRemoved"));
            this.render();
        },
        lang(d) { this.lang = d.v; I18N.setLang(d.v); document.documentElement.lang = d.v; prefs.set("lang", d.v); if (this.view === "map") Views.mapDestroy(), document.getElementById("viewport").replaceChildren(); this.render(); },
        theme() {
            this.theme = this.theme === "dark" ? "light" : "dark";
            document.documentElement.dataset.theme = this.theme; barsFor(this.theme); prefs.set("theme", this.theme); this.render();
        },
        async signin() {
            try { await store.signIn(); }
            catch (e) {
                console.error("signin", e);
                const c = String((e && (e.code || "")) + " " + (e && e.message || "")).toLowerCase();
                this.toast(I18N.t(/cancel|closed-by-user|popup-closed|12501/.test(c) ? "signInCancelled" : "signInFailed"));
            }
        },
        async signout() { await store.leave().catch(() => {}); await this.run(() => store.signOut()); this.resetDraft(); },
        async check() { await this.checkHere(true); },

        /* bildirim */
        pick(d) {
            this.draft[d.m] = this.draft[d.m] === d.v ? undefined : d.v;
            this.render();
        },
        pickhere(d) {                                          // yan yana kafeler: hangisindeyim?
            if (d.id === this.here.cafeId || !this.isHere(d.id)) return;
            this.here = { ...this.here, cafeId: d.id }; this.resetDraft(); this.render();
        },
        samplesw() { this.samples = !this.samples; prefs.set("samples", this.samples); this.render(); },
        anon() { this.draft.anon = !this.draft.anon; this.render(); },
        async share() {
            const r = this.draft, m = {};
            ["occupancy", "noise", "temperature", "outlets"].forEach((k) => { if (r[k]) m[k] = r[k]; });
            if (!Object.keys(m).length) return this.toast(I18N.t("pickOne"));
            await this.checkHere(true);                       // gonderirken bir daha dogrula
            if (this.here.cafeId !== r.cafeId) return this.toast(I18N.t(this.here.cafeId ? "toastSpotChanged" : "gateNotHere"));
            const cafeId = r.cafeId;
            const name = r.anon ? I18N.t("anonName") : this.displayName();
            if (await this.run(async () => { await this.confirmHere(cafeId); await store.addReport({ cafeId, name, ...m }); }, "toastLive")) {
                this.resetDraft(); this.trail = []; this.view = "home"; this.params = {}; this.go("detail", { id: cafeId });
            }
        },

        /* yorum ve sikayet */
        async comment(d) {
            const text = this.commentDraft.trim();
            if (!text) return;
            const c = { cafeId: d.id, name: this.commentAnon ? I18N.t("anonName") : this.displayName(), text: text.slice(0, 280) };
            if (this.commentAsk) c.question = true;
            if (await this.run(() => store.addComment(c), this.commentAsk ? "toastAsked" : "toastCommentAdded")) {
                this.commentDraft = ""; this.commentAsk = false; this.changed(true);
            }
        },
        commentanon() { this.commentAnon = !this.commentAnon; this.render(); },
        commentask() { this.commentAsk = !this.commentAsk; this.render(); },
        async answer(d) {
            await this.checkHere(true);
            if (!this.isHere(d.cafe)) return this.toast(I18N.t("onlyThereAnswers"));
            await this.run(async () => { await this.confirmHere(d.cafe); await store.answer(d.id, d.cafe, d.v); }, "toastAnswered");
        },
        async delcomment(d) {
            if (await this.confirm(I18N.t("confirmDeleteComment"), I18N.t("delete"))) this.run(() => store.deleteComment(d.id), "toastCommentDeleted");
        },
        async flag(d) {
            if (!this.user) return this.toast(I18N.t("gateLogin"));
            const reason = await this.askReason(I18N.t("flagTitle"));
            if (reason) this.run(() => store.flag(d.kind, d.id, reason), "toastFlagged");
        },

        /* yonetici: icerik degistiren hicbir islem yok */
        async hide(d) {
            const reason = await this.askReason(I18N.t("hideWhy"));
            if (!reason) return;
            const ids = this.data.flags.filter((f) => f.targetId === d.id).map((f) => f.id);
            this.run(async () => { await store.moderate(d.kind, d.id, true, reason); if (ids.length) await store.clearFlags(ids); }, "toastHidden");
        },
        restore(d) { return this.run(() => store.moderate(d.kind, d.id, false, "restored"), "toastReportRestored"); },
        dismiss(d) { return this.run(() => store.clearFlags(this.data.flags.filter((f) => f.targetId === d.id).map((f) => f.id)), "toastDismissed"); },
        async block(d) {
            if (await this.confirm(I18N.t("confirmBlock", { name: Views.esc(d.name) }), I18N.t("block"))) this.run(() => store.block(d.uid, d.name), "toastBlocked");
        },
        unblock(d) { return this.run(() => store.unblock(d.uid), "toastUnblocked"); },
        async linkwifi(d) {
            const w = store.demo ? { ok: true, bssid: "aa:bb:cc:00:00:02" } : await currentWifi(true);
            if (!w.ok) return this.toast(I18N.t("gate_" + w.reason));
            await this.run(async () => {
                const owner = await store.apOwner(w.bssid);
                if (owner && owner !== d.id) return this.toast(I18N.t("toastWifiTaken", { name: (this.cafe(owner) || { name: "?" }).name }));
                await store.linkAp(w.bssid, d.id);
                this.toast(I18N.t("toastWifiLinked"));
                this.checkHere(false);
            });
        },
        async clearwifi(d) {
            const c = this.cafe(d.id);
            if (await this.confirm(I18N.t("confirmClearWifi", { name: Views.esc(c.name) }), I18N.t("delete"))) this.run(() => store.clearAps(d.id));
        },
        visible(d) { return this.run(() => store.updateCafe(d.id, { visible: d.v === "1" })); },
        closed(d) { return this.run(() => store.updateCafe(d.id, { closed: d.v === "1" })); },
        async locate() {
            const p = await currentPosition();
            if (!p) return this.toast(I18N.t("toastNoLocation"));
            this.position = p;
            this.spotDraft.lat = p.lat.toFixed(6); this.spotDraft.lng = p.lng.toFixed(6);
            this.changed(true);
        },
        async addspot() {
            const s = this.spotDraft, num = (v) => parseFloat(String(v ?? "").replace(",", "."));
            const lat = num(s.lat), lng = num(s.lng), name = (s.name || "").trim().slice(0, 60);
            if (!name || !(Math.abs(lat) <= 90) || !(Math.abs(lng) <= 180)) return this.toast(I18N.t("fillNameCoords"));
            const key = (x) => x.toLocaleLowerCase("tr").replace(/[^\p{L}\p{N}]/gu, "");
            const near = buildCafes(this.data, { lat, lng }, [], Date.now())
                .find((c) => c.distance < 40 || (key(c.name) === key(name) && c.distance < 500));
            if (near && !(await this.confirm(I18N.t("duplicateWarn", { name: Views.esc(near.name), d: I18N.distance(near.distance) }), I18N.t("addSpotButton")))) return;
            const hour = (v, d) => { const n = parseInt(v, 10); return n >= 0 && n <= 24 ? n : d; };
            const area = (s.areaTr || "").trim() || "—";
            if (await this.run(() => store.addCafe({
                name, areaTr: area, areaEn: (s.areaEn || "").trim() || area, emoji: (s.emoji || "").trim() || "☕",
                lat, lng, openHour: hour(s.open, 8), closeHour: hour(s.close, 23), visible: true, closed: false
            }), "toastSpotAdded")) { this.spotDraft = {}; this.changed(true); }
        },
        async importcafes() {
            const list = this.missingCafes();
            if (list.length) await this.run(() => store.addCafes(list), "toastCafesAdded");
        },
        async samples() {
            if (!(await this.confirm(I18N.t("confirmSamples"), I18N.t("addSamples")))) return;
            const { SAMPLE_CAFES } = await import("./samples.js");
            this.run(async () => { for (const c of SAMPLE_CAFES) await store.addCafe(c); }, "toastSpotAdded");
        }
    }
};

window.App = App;
App.boot();
