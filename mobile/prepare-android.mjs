/* "npx cap add android" sonrasinda projeyi hazirlar: izinler, Wi-Fi eklentisi, Google girisi. */
import { readFileSync, writeFileSync, copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";

const app = "android/app/src/main";
const pkg = app + "/java/com/spothunters/studyscout/";
for (const f of ["MainActivity.java", "WifiSpotPlugin.java"]) copyFileSync("native/" + f, pkg + f);

// Simge: native/icon/icon-fg.svg ve icon-bg.svg dosyalarindan uretilen boylar
const res = app + "/res";
cpSync("native/icon/res", res, { recursive: true });
const adaptive = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_back"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`;
mkdirSync(res + "/mipmap-anydpi-v26", { recursive: true });
for (const f of ["ic_launcher", "ic_launcher_round"]) writeFileSync(res + "/mipmap-anydpi-v26/" + f + ".xml", adaptive);
// Acilis ekrani: hazir mavi gorsel yerine uygulamanin beyaz zemini
for (const d of readdirSync(res)) if (d.startsWith("drawable")) rmSync(res + "/" + d + "/splash.png", { force: true });
writeFileSync(res + "/drawable/splash.xml", `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><solid android:color="#FFFFFF"/></shape>
`);

const mf = app + "/AndroidManifest.xml";
const perms = ["ACCESS_WIFI_STATE", "ACCESS_NETWORK_STATE", "ACCESS_COARSE_LOCATION", "ACCESS_FINE_LOCATION"]
    .map((p) => `    <uses-permission android:name="android.permission.${p}" />\n`).join("");
let x = readFileSync(mf, "utf8");
if (!x.includes("ACCESS_WIFI_STATE")) writeFileSync(mf, x.replace("</manifest>", perms + "</manifest>"));

const vf = "android/variables.gradle";
x = readFileSync(vf, "utf8");
if (!x.includes("rgcfaIncludeGoogle")) writeFileSync(vf, x.replace(/\}\s*$/, "    rgcfaIncludeGoogle = true\n}\n"));

if (existsSync("google-services.json")) copyFileSync("google-services.json", "android/app/google-services.json");
else console.warn("google-services.json yok: Google girisi telefonda calismaz.");
