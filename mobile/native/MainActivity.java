package com.spothunters.studyscout;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(WifiSpotPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
