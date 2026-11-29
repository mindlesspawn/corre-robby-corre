package com.mindlesspawn.correrobbycorre;

import static org.junit.Assert.*;

import android.content.Context;
import android.graphics.Bitmap;
import android.os.SystemClock;
import android.webkit.WebView;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.File;
import java.io.FileOutputStream;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class GameLaunchTest {
    private String js(ActivityScenario<MainActivity> scenario, String script) throws Exception {
        CountDownLatch ready = new CountDownLatch(1);
        AtomicReference<String> result = new AtomicReference<>();
        scenario.onActivity(activity -> activity.getBridge().getWebView().evaluateJavascript(script, value -> {
            result.set(value);
            ready.countDown();
        }));
        assertTrue("WebView did not answer: " + script, ready.await(10, TimeUnit.SECONDS));
        return result.get();
    }

    private void waitFor(ActivityScenario<MainActivity> scenario, String condition) throws Exception {
        long deadline = SystemClock.elapsedRealtime() + 60000;
        while (SystemClock.elapsedRealtime() < deadline) {
            if ("true".equals(js(scenario, "Boolean(" + condition + ")"))) return;
            SystemClock.sleep(250);
        }
        fail("Game did not become ready: " + condition);
    }

    private void click(ActivityScenario<MainActivity> scenario, String selector) throws Exception {
        js(scenario, "document.querySelector('" + selector + "').click()");
    }

    private void back(ActivityScenario<MainActivity> scenario) {
        scenario.onActivity(activity -> activity.getOnBackPressedDispatcher().onBackPressed());
    }

    private void screenshot(ActivityScenario<MainActivity> scenario, String name) throws Exception {
        // The app never requests capture/storage permission; this is test-runner output only.
        // evaluateJavascript can finish before the WebView compositor presents that DOM.
        CountDownLatch rendered = new CountDownLatch(1);
        scenario.onActivity(activity -> activity.getBridge().getWebView().postVisualStateCallback(
            SystemClock.uptimeMillis(), new WebView.VisualStateCallback() {
                @Override
                public void onComplete(long requestId) { rendered.countDown(); }
            }
        ));
        assertTrue("WebView did not render " + name, rendered.await(30, TimeUnit.SECONDS));
        InstrumentationRegistry.getInstrumentation().waitForIdleSync();
        SystemClock.sleep(1000);
        Context context = InstrumentationRegistry.getInstrumentation().getTargetContext();
        File folder = context.getExternalFilesDir("qa");
        assertNotNull(folder);
        Bitmap bitmap = InstrumentationRegistry.getInstrumentation().getUiAutomation().takeScreenshot();
        assertNotNull(bitmap);
        try (FileOutputStream output = new FileOutputStream(new File(folder, name + ".png"))) {
            assertTrue(bitmap.compress(Bitmap.CompressFormat.PNG, 100, output));
        } finally {
            bitmap.recycle();
        }
    }

    @Test
    public void offlineGameLoadsSavesLanguageAndHandlesAndroidBack() throws Exception {
        Context context = InstrumentationRegistry.getInstrumentation().getTargetContext();
        assertEquals("com.mindlesspawn.correrobbycorre", context.getPackageName());
        assertTrue(context.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE).edit().clear().commit());
        try (ActivityScenario<MainActivity> scenario = ActivityScenario.launch(MainActivity.class)) {
            waitFor(scenario, "document.querySelector('#language-pick')?.children.length === 2 && !document.querySelector('#screen-language').hidden");
            assertEquals("\"https://localhost\"", js(scenario, "location.origin"));
            screenshot(scenario, "01-language");
            click(scenario, "#language-pick button[lang=en]");
            waitFor(scenario, "!document.querySelector('#screen-start').hidden && document.querySelector('#characters').children.length === 4");
            assertEquals("true", js(scenario, "document.querySelector('#scene').width > 0 && !document.querySelector('#btn-play').hidden"));
            screenshot(scenario, "02-home-en");

            click(scenario, "#btn-settings");
            // Apple purchases and browser Stripe links must not appear in this Android build.
            assertEquals("true", js(scenario, "document.querySelector('#btn-support').hidden"));
            click(scenario, "#btn-privacy");
            waitFor(scenario, "!document.querySelector('#screen-support').hidden && !document.querySelector('#support-gate').hidden");
            back(scenario);
            waitFor(scenario, "!document.querySelector('#screen-settings').hidden");
            click(scenario, "#languages button[data-lang=es]");
            waitFor(scenario, "document.querySelector('#languages button[data-lang=es]').getAttribute('aria-pressed') === 'true'");
            back(scenario);
            waitFor(scenario, "!document.querySelector('#screen-start').hidden");
            String saved = context.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE).getString("number-run-save-v1", null);
            assertNotNull("Language must be saved in native storage", saved);
            assertEquals("es", new JSONObject(saved).getString("language"));

            scenario.recreate();
            waitFor(scenario, "!document.querySelector('#screen-start')?.hidden && document.querySelector('#characters')?.children.length === 4 && document.querySelector('#languages button[data-lang=es]')?.getAttribute('aria-pressed') === 'true'");
            screenshot(scenario, "03-home-es-after-restart");
            click(scenario, "#btn-play");
            waitFor(scenario, "!document.querySelector('#screen-tutorial').hidden");
            click(scenario, "#btn-tutorial-skip");
            waitFor(scenario, "!document.querySelector('#hud').hidden && document.querySelector('#screen-pause').hidden && document.querySelector('#screen-tutorial').hidden && document.querySelector('#question').children.length > 0");
            screenshot(scenario, "04-gameplay");
            back(scenario);
            waitFor(scenario, "!document.querySelector('#screen-pause').hidden");
            screenshot(scenario, "05-paused-by-android-back");
            back(scenario);
            waitFor(scenario, "!document.querySelector('#screen-start').hidden");
        }
    }
}
