/* "npx cap add android" sonrasinda projeyi hazirlar: izinler, Wi-Fi eklentisi, Google girisi. */
import { readFileSync, writeFileSync, copyFileSync, existsSync } from "node:fs";

const app = "android/app/src/main";
const pkg = app + "/java/com/spothunters/studyscout/";
for (const f of ["MainActivity.java", "WifiSpotPlugin.java"]) copyFileSync("native/" + f, pkg + f);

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
