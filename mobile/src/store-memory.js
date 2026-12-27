/* Ornek veri modu (?demo=1): internet ve hesap istemez, hicbir sey kaydedilmez. */
import { SAMPLE_CAFES } from "./samples.js";

const ago = (m) => Date.now() - m * 60000;
let n = 0;
const id = () => "x" + (++n);
const cafes = SAMPLE_CAFES.map((c, i) => ({ ...c, id: "c" + i }));
const R = (c, m, occupancy, noise, temperature, outlets, name) => ({
    id: id(), cafeId: "c" + c, createdAt: ago(m), occupancy, noise, temperature, outlets, name, uid: "u-" + name, hidden: false });
const data = {
    cafes,
    reports: [
        R(0, 5, "empty", "low", "comfortable", "yes", "Elif K."), R(0, 22, "empty", "low", "comfortable", "yes", "Mert A."),
        R(0, 64, "medium", "medium", "warm", "few", "Ada T."), R(1, 12, "full", "high", "warm", "few", "Can Ö."),
        R(1, 38, "full", "high", "warm", "few", "Deniz Y."), R(2, 20, "medium", "medium", "cool", "no", "Ozan B."),
        R(3, 41, "empty", "low", "cool", "yes", "Ece G."), R(5, 8, "full", "medium", "comfortable", "yes", "Kaan S."),
        R(0, 260, "full", "high", "warm", "few", "Mert A."), R(0, 380, "medium", "low", "comfortable", "yes", "Ada T.")],
    comments: [
        { id: id(), cafeId: "c0", uid: "u-e", name: "Elif K.", text: "Cam kenarındaki prizler çalışmıyor, arka masalar iyi.", createdAt: ago(9), hidden: false },
        { id: id(), cafeId: "c1", uid: "u-h", name: "Huriye", text: "Masalar birleşiyor, 20 kişi rahat sığdık.", createdAt: ago(300), hidden: false },
        { id: "q0", cafeId: "c0", uid: "u-h", name: "Huriye", text: "20 kişilik yer var mı?", question: true, createdAt: ago(6), hidden: false }],
    presence: [[0, 2], [1, 9], [2, 4], [5, 7]].flatMap(([c, k]) =>
        Array.from({ length: k }, () => ({ id: id(), cafeId: "c" + c, lastSeen: ago(1) }))),
    answers: [],
    flags: [], blocked: [], aps: [{ id: "aa:bb:cc:00:00:01", cafeId: "c0" }]
};
data.flags.push({ id: "f1", kind: "reports", targetId: data.reports[4].id, uid: "z", reason: "false", at: ago(3) });

let user = null, onUserCb = () => {}, pub = () => {}, adm = () => {};
const PUB = ["cafes", "reports", "comments", "presence", "answers"];
const emit = (k) => (PUB.includes(k) ? pub : adm)(k, data[k].slice());
const drop = (k, f) => { data[k] = data[k].filter((x) => !f(x)); emit(k); };
const set = (k, i, patch) => { data[k] = data[k].map((x) => (x.id === i ? { ...x, ...patch } : x)); emit(k); };

export const store = {
    demo: true,
    fakeWifi: "aa:bb:cc:00:00:01",
    _data: data,
    watch(cb) { pub = cb; PUB.forEach(emit); return () => {}; },
    watchAdmin(cb) { adm = cb; ["flags", "blocked", "aps"].forEach(emit); return () => {}; },
    onUser(cb) { onUserCb = cb; cb(user); },
    async signIn() { user = { uid: "me", name: "Deneme Kullanıcı", email: "ornek@example.com", isAdmin: true, isBlocked: false }; onUserCb(user); },
    async signOut() { user = null; onUserCb(null); },
    async checkIn(b) {
        const ap = data.aps.find((a) => a.id === b);
        if (!ap) return null;
        data.presence = data.presence.filter((p) => p.id !== "mine");
        data.presence.push({ id: "mine", cafeId: ap.cafeId, lastSeen: Date.now() }); emit("presence");
        return ap.cafeId;
    },
    fakePosition: null,
    async checkInNear() {},
    async answer(commentId, cafeId, value) {
        data.answers = data.answers.filter((a) => a.id !== commentId + "_me").concat({ id: commentId + "_me", commentId, cafeId, value, at: Date.now() });
        emit("answers");
    },
    async leave() { drop("presence", (p) => p.id === "mine"); },
    async addReport(r) { data.reports.unshift({ ...r, id: id(), uid: "me", hidden: false, createdAt: Date.now() }); emit("reports"); },
    async addComment(c) { data.comments.unshift({ ...c, id: id(), uid: "me", hidden: false, createdAt: Date.now() }); emit("comments"); },
    async deleteComment(i) { drop("comments", (c) => c.id === i); },
    async flag(kind, targetId, reason) { data.flags.push({ id: "me_" + targetId, kind, targetId, uid: "me", reason, at: Date.now() }); emit("flags"); },
    async moderate(kind, i, hidden, reason) { set(kind, i, { hidden, moderation: { by: "me", at: Date.now(), reason } }); },
    async clearFlags(ids) { drop("flags", (f) => ids.includes(f.id)); },
    async block(uid, name) { data.blocked.push({ id: uid, name }); emit("blocked"); },
    async unblock(uid) { drop("blocked", (b) => b.id === uid); },
    async addCafes(list) { list.forEach((c) => data.cafes.push({ ...c.data, id: c.id })); emit("cafes"); },
    async addCafe(c) { data.cafes.push({ ...c, id: id() }); emit("cafes"); },
    async updateCafe(i, patch) { set("cafes", i, patch); },
    async apOwner(b) { const a = data.aps.find((x) => x.id === b); return a ? a.cafeId : null; },
    async linkAp(b, cafeId) { data.aps = data.aps.filter((a) => a.id !== b).concat({ id: b, cafeId }); emit("aps"); },
    async clearAps(cafeId) { drop("aps", (a) => a.cafeId === cafeId); }
};
