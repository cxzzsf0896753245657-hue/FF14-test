package tw.ff14.submarine;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.provider.Settings;
import android.util.Log;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import org.json.JSONException;

public class MainActivity extends Activity {
    static volatile boolean visible = false;
    private static final int ASK = 1, PICK = 2;
    private WebView web;
    private SiteFiles files;
    private ValueCallback<Uri[]> picking;
    private long loadedAt, hiddenAt;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        files = new SiteFiles(this);
        Ships.channel(this);
        openPage();
        SharedPreferences p = getSharedPreferences("app", MODE_PRIVATE);
        if (!p.getBoolean("asked", false) && !canNotify()) { p.edit().putBoolean("asked", true).apply(); askNotify(); }
    }

    private void openPage() {
        // 只有測試用的安裝檔可以從電腦檢查網頁內容，正式的不行
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.page_bg));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setTextZoom(100); s.setUseWideViewPort(true); s.setLoadWithOverviewMode(true);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.addJavascriptInterface(new Bridge(), "DiveApp");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return "GET".equals(r.getMethod()) ? files.serve(r.getUrl().toString()) : null;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (SiteFiles.owns(u.toString())) return false;
                String k = u.getScheme();   // 站外連結交給手機的瀏覽器或郵件
                if ("https".equals(k) || "http".equals(k) || "mailto".equals(k)) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { Log.w("App", "link", e); }
                }
                return true;
            }
            @Override public void onPageFinished(WebView v, String url) { loadedAt = SystemClock.elapsedRealtime(); }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                if (v == web) { ((ViewGroup) v.getParent()).removeView(v); v.destroy(); web = null; if (visible) openPage(); }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (picking != null) picking.onReceiveValue(null);
                picking = cb;
                try { startActivityForResult(p.createIntent(), PICK); return true; }
                catch (ActivityNotFoundException e) { picking = null; return false; }
            }
        });
        FrameLayout f = new FrameLayout(this);
        f.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(f);
        web.loadUrl(SiteFiles.BASE);
    }

    @Override protected void onStart() {
        super.onStart();
        visible = true;
        ((NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE)).cancelAll();
        if (web == null) { openPage(); return; }
        web.onResume();
        long now = SystemClock.elapsedRealtime();
        // 放在背景很久才回來：重新載入，拿到網站的新版本（資料都已經存好）
        if (hiddenAt > 0 && now - hiddenAt > 30 * 60000L && now - loadedAt > 12 * Ships.HOUR) web.reload();
        js("window.__diveResume&&__diveResume()");
    }
    @Override protected void onStop() {
        super.onStop();
        visible = false; hiddenAt = SystemClock.elapsedRealtime();
        if (web != null) web.onPause();
    }
    @Override protected void onDestroy() {
        if (web != null) { ((ViewGroup) web.getParent()).removeView(web); web.destroy(); web = null; }
        super.onDestroy();
    }

    private void js(String s) { if (web != null) web.evaluateJavascript(s, null); }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        if (web == null) { moveTaskToBack(true); return; }
        web.evaluateJavascript("!!(window.__diveBack&&__diveBack())", new ValueCallback<String>() {
            @Override public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); }
        });
    }

    @Override protected void onActivityResult(int req, int res, Intent d) {
        super.onActivityResult(req, res, d);
        if (req == PICK && picking != null) { picking.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, d)); picking = null; }
    }

    private boolean canNotify() { return ((NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE)).areNotificationsEnabled(); }

    private void askNotify() {
        SharedPreferences p = getSharedPreferences("app", MODE_PRIVATE);
        boolean canAsk = Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
            && (!p.getBoolean("refused", false) || shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS));
        if (canAsk) { requestPermissions(new String[] { Manifest.permission.POST_NOTIFICATIONS }, ASK); return; }
        // 系統不會再問了，直接開這個 App 的通知設定
        startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()));
    }
    @Override public void onRequestPermissionsResult(int req, String[] p, int[] r) {
        if (req != ASK) return;
        if (!canNotify()) getSharedPreferences("app", MODE_PRIVATE).edit().putBoolean("refused", true).apply();
        js("window.__diveResume&&__diveResume()");
    }

    /** 網頁能叫 App 做的事，只有這幾件。 */
    private final class Bridge {
        @JavascriptInterface public void ships(String json) {
            try { Ships.fromPage(getApplicationContext(), json, System.currentTimeMillis()); }
            catch (JSONException e) { Log.w("App", "ships", e); }
        }
        @JavascriptInterface public boolean canNotify() { return MainActivity.this.canNotify(); }
        @JavascriptInterface public void askNotify() { runOnUiThread(new Runnable() { @Override public void run() { MainActivity.this.askNotify(); } }); }
        @JavascriptInterface public void show(String title, String body) {
            if (canNotify()) Ships.post(getApplicationContext(), "page:" + body, title, body, System.currentTimeMillis());
        }
        @JavascriptInterface public void copy(String text) {
            ((ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("", text));
        }
        @JavascriptInterface public void bars(final int r, final int g, final int b) {
            runOnUiThread(new Runnable() { @SuppressWarnings("deprecation") @Override public void run() {
                int c = Color.rgb(r, g, b);
                getWindow().setStatusBarColor(c); getWindow().setNavigationBarColor(c);
                boolean light = (r * 299 + g * 587 + b * 114) / 1000 > 150;
                View d = getWindow().getDecorView(); int f = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                d.setSystemUiVisibility(light ? d.getSystemUiVisibility() | f : d.getSystemUiVisibility() & ~f);
            } });
        }
    }
}
