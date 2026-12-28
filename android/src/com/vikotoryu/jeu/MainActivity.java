package com.vikotoryu.jeu;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Display;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/** The whole game lives in assets/game. This class only shows it full screen and lends it a few phone features. */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net", HOME = "https://" + HOST + "/index.html";
    private static final String ONLINE = "https://raw.githubusercontent.com/YouennDC/vikotoryu/main/", PAGE = "https://github.com/YouennDC/vikotoryu/raw/main/Vikotoryu.apk";
    private WebView web;
    private Updater up;
    private int notch = 0;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        try {
            up = new Updater(new File(getFilesDir(), "maj"), new Updater.Bundle() { @Override public InputStream open(String path) throws IOException { return getAssets().open("game/" + path); } }, ONLINE);
        } catch (IOException e) { throw new IllegalStateException(e); }
        Window w = getWindow();
        w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        fastest(w);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(10, 6, 16));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setTextZoom(100); s.setSupportZoom(false);
        web.addJavascriptInterface(new Phone(), "VikoApp");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return HOST.equals(r.getUrl().getHost()) ? asset(r.getUrl().getPath()) : nothing(); }
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !HOST.equals(r.getUrl().getHost()); }
            @Override public void onPageFinished(WebView v, String url) { tellNotch(); }
        });
        web.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets in) { notch = cutout(in); tellNotch(); return in; }
        });
        setContentView(web);
        web.loadUrl(HOME);
    }

    // ---------- files of the game, straight from the app: no network at all ----------
    private WebResourceResponse nothing() { return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", new HashMap<String, String>(), new ByteArrayInputStream(new byte[0])); }
    private WebResourceResponse asset(String path) {
        if (path == null || path.contains("..")) return nothing();
        if (path.equals("/")) path = "/index.html";
        String ext = path.substring(path.lastIndexOf('.') + 1), type = ext.equals("html") ? "text/html" : ext.equals("js") ? "text/javascript" : ext.equals("png") ? "image/png" : ext.equals("woff2") ? "font/woff2" : "application/octet-stream";
        try {
            Map<String, String> h = new HashMap<String, String>(); h.put("Cache-Control", "no-cache");
            return new WebResourceResponse(type, type.startsWith("text") ? "utf-8" : null, 200, "OK", h, up.open(path.substring(1)));
        } catch (IOException e) { return nothing(); }
    }

    // ---------- screen: full, awake, and as fast as it goes ----------
    private void fastest(Window w) {
        Display.Mode now = getWindowManager().getDefaultDisplay().getMode(), best = now;
        for (Display.Mode m : getWindowManager().getDefaultDisplay().getSupportedModes())
            if (m.getPhysicalWidth() == now.getPhysicalWidth() && m.getPhysicalHeight() == now.getPhysicalHeight() && m.getRefreshRate() > best.getRefreshRate() && m.getRefreshRate() < 145) best = m;
        WindowManager.LayoutParams p = w.getAttributes(); p.preferredDisplayModeId = best.getModeId();
        try { WindowManager.LayoutParams.class.getField("layoutInDisplayCutoutMode").setInt(p, Build.VERSION.SDK_INT >= 30 ? 3 : 1); } catch (Exception ignored) { }      // draw behind the camera hole
        w.setAttributes(p);
    }
    @SuppressWarnings("deprecation")
    private void hideBars() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }
    private int cutout(WindowInsets in) {
        try { Object c = WindowInsets.class.getMethod("getDisplayCutout").invoke(in); return c == null ? 0 : (Integer) c.getClass().getMethod("getSafeInsetTop").invoke(c); } catch (Exception e) { return 0; }
    }
    private void tellNotch() {
        int dp = Math.round(notch / getResources().getDisplayMetrics().density);
        web.evaluateJavascript("document.documentElement.style.setProperty('--sat','" + dp + "px')", null);
    }
    @Override public void onWindowFocusChanged(boolean focus) { super.onWindowFocusChanged(focus); if (focus) hideBars(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); hideBars(); }
    @Override protected void onPause() { web.onPause(); super.onPause(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        web.evaluateJavascript("window.__viko?__viko.back():false", new ValueCallback<String>() { @Override public void onReceiveValue(String handled) { if (!"true".equals(handled)) finish(); } });
    }

    // ---------- updates ----------
    private void look(final boolean asked) {
        new Thread(new Runnable() { @Override public void run() {
            final String r = up.check(); if (!asked && !r.equals("ready") && !r.equals("shell")) return; final Updater.Pack p = up.found;
            runOnUiThread(new Runnable() { @Override public void run() { web.evaluateJavascript("window.__viko&&__viko.update('" + r + "'," + (p == null ? 0 : p.version) + "," + quote(p == null ? "" : p.notes) + ")", null); } });
        } }).start();
    }
    private static String quote(String t) { StringBuilder b = new StringBuilder("'"); for (char c : t.toCharArray()) b.append(c < 32 || c == '\'' || c == '\\' || c == '<' || c > 126 ? String.format("\\u%04x", (int) c) : String.valueOf(c)); return b.append("'").toString(); }

    // ---------- what the page may ask for ----------
    private class Phone {
        @JavascriptInterface public void share(final String text) {
            runOnUiThread(new Runnable() { @Override public void run() { startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), "Partager")); } });
        }
        @JavascriptInterface public void ready() { up.ready(); look(false); }
        @JavascriptInterface public void check() { look(true); }
        @JavascriptInterface public void restart() { runOnUiThread(new Runnable() { @Override public void run() { up.choose(); web.loadUrl(HOME); } }); }
        @JavascriptInterface public void open() { runOnUiThread(new Runnable() { @Override public void run() { try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(PAGE))); } catch (Exception ignored) { } } }); }
        @JavascriptInterface public void copy(String text) { ((ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Vikotoryu", text)); }
        @JavascriptInterface public String paste() {
            ClipData c = ((ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE)).getPrimaryClip();
            return c == null || c.getItemCount() == 0 ? "" : String.valueOf(c.getItemAt(0).coerceToText(MainActivity.this));
        }
    }
}
