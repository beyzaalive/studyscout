/* Firebase: giris + ortak veritabani. Herkes ayni veriyi canli gorur. */
import { initializeApp } from "firebase/app";
import {
    getAuth, initializeAuth, indexedDBLocalPersistence, GoogleAuthProvider,
    signInWithPopup, signInWithCredential, signOut, onAuthStateChanged
} from "firebase/auth";
import {
    getFirestore, collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc, writeBatch,
    onSnapshot, query, where, orderBy, limit, serverTimestamp
} from "firebase/firestore";
import { FirebaseAuthentication } from "@capacitor-firebase/authentication";
import { firebaseConfig } from "./firebase-config.js";
import { isNative } from "./native.js";

const app = initializeApp(firebaseConfig);
const auth = isNative ? initializeAuth(app, { persistence: indexedDBLocalPersistence }) : getAuth(app);
const db = getFirestore(app);
const ms = (v) => (v && v.toMillis ? v.toMillis() : Date.now());
const rows = (snap) => snap.docs.map((d) => {
    const x = d.data({ serverTimestamps: "estimate" });
    ["createdAt", "lastSeen", "at"].forEach((k) => { if (k in x) x[k] = ms(x[k]); });
    return { ...x, id: d.id };
});

export const store = {
    demo: false,

    /** Herkese acik verileri canli dinler. */
    watch(onData, onError) {
        const c = (n) => collection(db, n);
        const stop = [
            onSnapshot(c("cafes"), (s) => onData("cafes", rows(s)), onError),
            onSnapshot(query(c("reports"), orderBy("createdAt", "desc"), limit(400)),
                (s) => onData("reports", rows(s)), onError),
            onSnapshot(query(c("comments"), orderBy("createdAt", "desc"), limit(300)),
                (s) => onData("comments", rows(s)), onError),
            // Cevaplar okunamazsa uygulamanin kalani calismaya devam etsin
            onSnapshot(query(c("answers"), orderBy("at", "desc"), limit(400)),
                (s) => onData("answers", rows(s)), (e) => console.error("answers", e)),
            onSnapshot(query(c("presence"), where("lastSeen", ">", new Date(Date.now() - 10 * 60000))),
                (s) => onData("presence", rows(s)), onError)
        ];
        return () => stop.forEach((f) => f());
    },

    watchAdmin(onData, onError) {
        const stop = ["flags", "blocked", "aps"].map((n) =>
            onSnapshot(collection(db, n), (s) => onData(n, rows(s)), onError));
        return () => stop.forEach((f) => f());
    },

    onUser(cb) {
        return onAuthStateChanged(auth, async (u) => {
            if (!u) return cb(null);
            const user = { uid: u.uid, name: u.displayName || u.email || "", email: u.email || "" };
            const has = async (col) => (await getDoc(doc(db, col, u.uid))).exists();
            try { [user.isAdmin, user.isBlocked] = await Promise.all([has("admins"), has("blocked")]); }
            catch (e) { console.error("role", e); user.isAdmin = false; user.isBlocked = false; }
            if (auth.currentUser && auth.currentUser.uid === u.uid) cb(user);
        });
    },

    async signIn() {
        if (isNative) {
            // Google'in kendi penceresi telefonda acilir, bize sadece imzali kimlik gelir
            const r = await FirebaseAuthentication.signInWithGoogle({ skipNativeAuth: true });
            await signInWithCredential(auth, GoogleAuthProvider.credential(r.credential.idToken));
        } else {
            const p = new GoogleAuthProvider();
            p.setCustomParameters({ prompt: "select_account" });
            await signInWithPopup(auth, p);
        }
        // HW 05'teki hesap kaydi: saglayicinin verdigi benzersiz kimlige bagli
        const u = auth.currentUser, ref = doc(db, "users", u.uid);
        const base = { name: u.displayName || "", email: u.email || "", lastLoginAt: serverTimestamp() };
        if (!(await getDoc(ref)).exists()) base.createdAt = serverTimestamp();
        await setDoc(ref, base, { merge: true });
    },

    async signOut() {
        if (isNative) await FirebaseAuthentication.signOut().catch(() => {});
        await signOut(auth);
    },

    /** Bagli olunan Wi-Fi kayitli bir mekana aitse orada oldugunu isaretler. */
    async checkIn(bssid) {
        const uid = auth.currentUser.uid;
        const ap = await getDoc(doc(db, "aps", bssid));
        if (!ap.exists()) return null;
        const cafeId = ap.data().cafeId;
        await setDoc(doc(db, "checkins", uid), { cafeId, bssid, at: serverTimestamp() });
        await setDoc(doc(db, "presence", await this._key(uid)), { cafeId, lastSeen: serverTimestamp() });
        return cafeId;
    },

    /** Wi-Fi yoksa: konumla dogrulama. Sadece bildirim ya da cevap gonderilirken yazilir. */
    checkInNear: (cafeId, p) => setDoc(doc(db, "checkins", auth.currentUser.uid),
        { cafeId, lat: p.lat, lng: p.lng, at: serverTimestamp() }),

    async answer(commentId, cafeId, value) {
        const key = await this._key(auth.currentUser.uid);
        await setDoc(doc(db, "answers", commentId + "_" + key), { commentId, cafeId, value, at: serverTimestamp() });
    },

    async leave() {
        const uid = auth.currentUser && auth.currentUser.uid;
        if (!uid) return;
        await deleteDoc(doc(db, "presence", await this._key(uid)));
    },

    async _key(uid) {
        if (this._k && this._k.uid === uid) return this._k.key;
        const ref = doc(db, "presenceKeys", uid), s = await getDoc(ref);
        let key = s.exists() ? s.data().key : null;
        if (!key) { key = crypto.randomUUID(); await setDoc(ref, { key }); }
        this._k = { uid, key };
        return key;
    },

    addReport: (r) => addDoc(collection(db, "reports"),
        { ...r, uid: auth.currentUser.uid, hidden: false, createdAt: serverTimestamp() }),
    addComment: (c) => addDoc(collection(db, "comments"),
        { ...c, uid: auth.currentUser.uid, hidden: false, createdAt: serverTimestamp() }),
    deleteComment: (id) => deleteDoc(doc(db, "comments", id)),
    flag: (kind, targetId, reason) => {
        const uid = auth.currentUser.uid;
        return setDoc(doc(db, "flags", uid + "_" + targetId),
            { kind, targetId, uid, reason, at: serverTimestamp() });
    },

    /* --- yonetici --- */
    moderate: (kind, id, hidden, reason) => updateDoc(doc(db, kind, id),
        { hidden, moderation: { by: auth.currentUser.uid, at: serverTimestamp(), reason } }),
    async clearFlags(ids) {
        const b = writeBatch(db);
        ids.forEach((id) => b.delete(doc(db, "flags", id)));
        await b.commit();
    },
    block: (uid, name) => setDoc(doc(db, "blocked", uid), { name, at: serverTimestamp() }),
    unblock: (uid) => deleteDoc(doc(db, "blocked", uid)),
    addCafe: (c) => addDoc(collection(db, "cafes"), c),
    addCafes: (list) => Promise.all(list.map((c) => setDoc(doc(db, "cafes", c.id), c.data))),
    updateCafe: (id, patch) => updateDoc(doc(db, "cafes", id), patch),
    async apOwner(bssid) {
        const s = await getDoc(doc(db, "aps", bssid));
        return s.exists() ? s.data().cafeId : null;
    },
    linkAp: (bssid, cafeId) => setDoc(doc(db, "aps", bssid), { cafeId }),
    async clearAps(cafeId) {
        const s = await getDocs(query(collection(db, "aps"), where("cafeId", "==", cafeId)));
        const b = writeBatch(db);
        s.docs.forEach((d) => b.delete(d.ref));
        await b.commit();
    }
};
