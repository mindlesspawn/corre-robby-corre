package com.mindlesspawn.correrobbycorre;

import android.content.pm.ActivityInfo;
import android.os.Bundle;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Phones are played upright; tablets and resizable windows keep their layout freedom.
        if (getResources().getConfiguration().smallestScreenWidthDp < 600) {
            setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        }
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() == null) {
                    moveTaskToBack(true);
                    return;
                }
                // The game cancels this event when it closes a panel or pauses a round.
                getBridge().getWebView().evaluateJavascript(
                    "window.dispatchEvent(new Event('android-back', { cancelable: true }))",
                    unhandled -> {
                        if ("true".equals(unhandled)) moveTaskToBack(true);
                    }
                );
            }
        });
    }
}
