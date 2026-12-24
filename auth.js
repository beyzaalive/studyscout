// StudyScout: federated sign-in (Google, through Firebase Authentication)
// Protocol: OpenID Connect / OAuth 2.0, handled by the official Firebase JS SDK.
// The user types the Google password only on Google's own page, never in StudyScout.

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore, doc, getDoc, setDoc, addDoc, getDocs, collection, query, orderBy, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const HOME = "girissayfasi.html";
const configured = !String(firebaseConfig.apiKey || "").startsWith("YOUR_");
const requiresAuth = document.body.dataset.requireAuth === "true";

let auth = null;
let db = null;
if (configured) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
}

/* ---------- small helpers ---------- */

function el(tag, attrs = {}, text) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "class") node.className = value;
    else node.setAttribute(key, value);
  }
  if (text !== undefined) node.textContent = text;
  return node;
}

function thisPage() {
  return location.pathname.split("/").pop() || HOME;
}

// Only allow simple page names such as "update.html" as a redirect target.
function safeNext(value) {
  return /^[A-Za-z0-9_-]+\.html$/.test(value || "") ? value : HOME;
}

function showBanner(text) {
  const main = document.querySelector("main") || document.body;
  main.prepend(el("p", { class: "auth-banner" }, text));
}

function friendlyError(err) {
  const code = (err && err.code) || "";
  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
    return "Sign-in was cancelled. Nothing was changed, you can try again.";
  }
  if (code === "auth/popup-blocked") {
    return "Your browser blocked the sign-in window. Allow pop-ups for this page and try again.";
  }
  if (code === "auth/unauthorized-domain") {
    return "This address is not authorized for sign-in. Open the app from http://localhost.";
  }
  if (code === "app/account-setup-failed") {
    return "You signed in with Google, but your StudyScout account could not be created. Please try again.";
  }
  return "Sign-in failed. Please try again.";
}

/* ---------- accounts ---------- */

// Account linking: the user is identified by the provider's unique user ID (user.uid),
// never by name. First sign-in creates the record, later sign-ins find the same one.
async function ensureUserRecord(user) {
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      name: user.displayName || "",
      email: user.email || "",
      provider: "google.com",
      createdAt: serverTimestamp(),
      lastLoginAt: serverTimestamp()
    });
    return "created";
  }
  await setDoc(ref, { lastLoginAt: serverTimestamp() }, { merge: true });
  return "existing";
}

async function signInWithGoogle() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const result = await signInWithPopup(auth, provider);
  try {
    const status = await ensureUserRecord(result.user);
    return { user: result.user, status };
  } catch (err) {
    console.error("account setup error code:", err && err.code);
    await signOut(auth);
    const failure = new Error("account setup failed");
    failure.code = "app/account-setup-failed";
    throw failure;
  }
}

async function doSignOut() {
  await signOut(auth);
}

/* ---------- header (sign in / user name + sign out) ---------- */

function renderHeader(user) {
  const header = document.querySelector(".main-header");
  if (!header) return;
  let box = document.getElementById("auth-box");
  if (!box) {
    box = el("div", { id: "auth-box", class: "auth-box" });
    header.appendChild(box);
  }
  box.replaceChildren();
  if (user) {
    const firstName = (user.displayName || user.email || "Account").split(" ")[0];
    const signOutButton = el("button", { type: "button", class: "auth-btn", id: "signout-btn" }, "Sign out");
    signOutButton.addEventListener("click", doSignOut);
    box.append(el("a", { class: "auth-user", href: "account.html" }, firstName), signOutButton);
  } else {
    const next = thisPage() === "login.html" ? "" : "?next=" + encodeURIComponent(thisPage());
    box.append(el("a", { class: "auth-btn", href: "login.html" + next }, "Sign in"));
  }
}

/* ---------- login page ---------- */

let lastStatus = null;

function renderLogin(user) {
  const root = document.getElementById("login-root");
  if (!root) return;
  root.replaceChildren();
  const next = safeNext(new URLSearchParams(location.search).get("next"));

  if (!user) {
    const message = el("p", { class: "auth-message", id: "auth-message", role: "alert" });
    const button = el("button", { type: "button", class: "main-button google-btn", id: "google-signin" }, "Sign in with Google");
    button.addEventListener("click", async () => {
      button.disabled = true;
      message.textContent = "";
      try {
        const result = await signInWithGoogle();
        lastStatus = result.status;
        renderLogin(result.user);
      } catch (err) {
        console.error("sign-in error code:", err && err.code);
        message.textContent = friendlyError(err);
        button.disabled = false;
      }
    });
    root.append(
      el("h2", {}, "Sign in to share updates"),
      el("p", { class: "auth-note" }, "Use your Google account. StudyScout receives only your name and email address, and never sees or stores your Google password."),
      button,
      message
    );
    return;
  }

  const title = lastStatus === "created" ? "Account created ✓"
    : lastStatus === "existing" ? "Welcome back ✓"
    : "You are signed in ✓";
  const signOutButton = el("button", { type: "button", class: "auth-btn", id: "login-signout" }, "Sign out");
  signOutButton.addEventListener("click", () => { lastStatus = null; doSignOut(); });
  root.append(
    el("h2", {}, title),
    el("p", { class: "auth-note" }, (user.displayName || "Signed in") + " · " + (user.email || "")),
    el("a", { class: "main-button", href: next }, "Continue →"),
    signOutButton
  );
}

/* ---------- account page: the signed-in user's own updates ---------- */

async function renderAccount(user) {
  const root = document.getElementById("account-root");
  if (!root) return;
  const list = el("ul", { class: "update-list" });
  root.replaceChildren(
    el("h2", {}, user.displayName || "Your account"),
    el("p", { class: "auth-note" }, user.email || ""),
    el("h3", {}, "Your updates"),
    list
  );
  try {
    const snap = await getDocs(query(collection(db, "users", user.uid, "updates"), orderBy("createdAt", "desc")));
    if (snap.empty) {
      list.append(el("li", {}, "You have not shared any updates yet."));
      return;
    }
    snap.forEach((item) => {
      const u = item.data();
      const when = u.createdAt && u.createdAt.toDate ? u.createdAt.toDate().toLocaleString() : "just now";
      list.append(el("li", {}, `${u.cafeName}: ${u.occupancy}, noise ${u.noise}, ${u.temperature}, outlets ${u.outlets} · ${when}`));
    });
  } catch (err) {
    console.error("load updates error code:", err && err.code);
    list.append(el("li", {}, "Could not load your updates."));
  }
}

/* ---------- update form: save the update under the signed-in user ---------- */

let formBound = false;

function bindUpdateForm(form) {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const user = auth.currentUser;
    if (!user) { location.replace("login.html?next=update.html"); return; }

    const button = document.getElementById("submit-update");
    const select = document.getElementById("cafe-select");
    let errorLine = document.getElementById("form-error");
    if (!errorLine) {
      errorLine = el("p", { class: "auth-message", id: "form-error", role: "alert" });
      button.before(errorLine);
    }
    errorLine.textContent = "";
    button.disabled = true;

    const data = new FormData(form);
    try {
      await addDoc(collection(db, "users", user.uid, "updates"), {
        cafeId: select.value,
        cafeName: select.options[select.selectedIndex].text.split(" · ")[0],
        occupancy: data.get("occupancy"),
        noise: data.get("noise"),
        temperature: data.get("temperature"),
        outlets: data.get("outlets"),
        createdAt: serverTimestamp()
      });
      location.href = "cafe-status.html?cafe=" + encodeURIComponent(select.value) + "&shared=1";
    } catch (err) {
      console.error("save update error code:", err && err.code);
      errorLine.textContent = "Your update could not be saved. Please try again.";
      button.disabled = false;
    }
  });
}

/* ---------- start ---------- */

function initPage(user) {
  renderLogin(user);
  if (user) renderAccount(user);
  const form = document.getElementById("update-form");
  if (form && user && !formBound) {
    formBound = true;
    bindUpdateForm(form);
  }
  if (new URLSearchParams(location.search).get("shared") === "1" && !document.querySelector(".auth-banner")) {
    showBanner("✓ Thanks! Your update was saved to your account.");
  }
}

if (!configured) {
  document.body.classList.add("auth-ready");
  renderHeader(null);
  showBanner("Sign-in is not set up yet. Fill in firebase-config.js (see KURULUM.md).");
} else {
  onAuthStateChanged(auth, (user) => {
    if (requiresAuth && !user) {
      location.replace("login.html?next=" + encodeURIComponent(thisPage()));
      return;
    }
    document.body.classList.add("auth-ready");
    renderHeader(user);
    initPage(user);
  });
}
