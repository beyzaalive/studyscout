package com.spothunters.studyscout;

import android.Manifest;
import android.content.Context;
import android.location.LocationManager;
import android.net.wifi.WifiInfo;
import android.net.wifi.WifiManager;
import androidx.core.location.LocationManagerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/** Telefonun su anda bagli oldugu Wi-Fi erisim noktasinin kimligini (BSSID) okur. */
@CapacitorPlugin(
    name = "WifiSpot",
    permissions = {
        @Permission(
            alias = "location",
            strings = { Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION }
        )
    }
)
public class WifiSpotPlugin extends Plugin {

    @PluginMethod
    public void current(PluginCall call) {
        if (getPermissionState("location") == PermissionState.GRANTED) {
            read(call);
        } else if (Boolean.TRUE.equals(call.getBoolean("ask", false))) {
            requestPermissionForAlias("location", call, "afterPermission");
        } else {
            fail(call, "permission");
        }
    }

    @PermissionCallback
    private void afterPermission(PluginCall call) {
        if (getPermissionState("location") == PermissionState.GRANTED) read(call);
        else fail(call, "permission");
    }

    private void fail(PluginCall call, String reason) {
        JSObject out = new JSObject();
        out.put("ok", false);
        out.put("reason", reason);
        call.resolve(out);
    }

    @SuppressWarnings("deprecation")
    private void read(PluginCall call) {
        Context app = getContext().getApplicationContext();
        LocationManager lm = (LocationManager) app.getSystemService(Context.LOCATION_SERVICE);
        if (lm == null || !LocationManagerCompat.isLocationEnabled(lm)) {
            fail(call, "location_off");
            return;
        }
        WifiManager wifi = (WifiManager) app.getSystemService(Context.WIFI_SERVICE);
        WifiInfo info = wifi == null ? null : wifi.getConnectionInfo();
        String bssid = info == null ? null : info.getBSSID();
        if (bssid == null || bssid.equals("02:00:00:00:00:00") || bssid.equals("00:00:00:00:00:00")) {
            fail(call, "no_wifi");
            return;
        }
        JSObject out = new JSObject();
        out.put("ok", true);
        out.put("bssid", bssid.toLowerCase(java.util.Locale.ROOT));
        call.resolve(out);
    }
}
