/* Telefonun ozellikleri: bagli Wi-Fi ve konum. */
import { Capacitor, SystemBars, registerPlugin } from "@capacitor/core";

export const isNative = Capacitor.isNativePlatform();
const WifiSpot = registerPlugin("WifiSpot");

/** Saat ve pil simgeleri uygulamanin temasinda okunur kalsin */
export function barsFor(theme) {
    if (isNative && SystemBars) SystemBars.setStyle({ style: theme === "dark" ? "DARK" : "LIGHT" }).catch((e) => console.error("bars", e));
}

/** { ok:true, bssid } ya da { ok:false, reason: web | permission | location_off | no_wifi } */
export async function currentWifi(ask) {
    if (!isNative) return { ok: false, reason: "web" };
    try { return await WifiSpot.current({ ask: !!ask }); }
    catch (e) { console.error("wifi", e); return { ok: false, reason: "no_wifi" }; }
}

export function currentPosition() {
    return new Promise((resolve) => {
        if (!navigator.geolocation) return resolve(null);
        navigator.geolocation.getCurrentPosition(
            (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }),
            () => resolve(null),
            { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
    });
}
