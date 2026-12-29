package tw.ff14.submarine;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.webkit.WebResourceResponse;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * 網站檔案：有網路時拿正式站最新的，拿不到就用手機裡存的上一份，再沒有就用 App 內附的那一份。
 * 所以正式站更新後 App 會跟著更新，沒網路時也打得開。
 */
final class SiteFiles {
    static final String BASE = "https://cxzzsf0896753245657-hue.github.io/Final-Fantasy-XIV-watre/";

    private final Context ctx;
    private final SharedPreferences etags;
    private final File dir;
    private volatile long downUntil = 0;

    SiteFiles(Context c) {
        ctx = c.getApplicationContext();
        etags = ctx.getSharedPreferences("etag", Context.MODE_PRIVATE);
        dir = new File(ctx.getFilesDir(), "site");
        // App 換版時，內附的網站可能比存著的新，舊的存檔全部作廢
        String v = "?";
        try { PackageInfo p = ctx.getPackageManager().getPackageInfo(ctx.getPackageName(), 0); v = p.versionName + "/" + p.lastUpdateTime; } catch (Exception e) { /* 用 ? */ }
        if (!v.equals(etags.getString("app", null))) { wipe(dir); etags.edit().clear().putString("app", v).apply(); }
    }

    static boolean owns(String url) { return url != null && url.startsWith(BASE); }

    /** 只處理網站底下的檔案；回傳 null 代表不是這裡管的。 */
    WebResourceResponse serve(String url) {
        String path = pathOf(url);
        if (path == null) return null;
        try {
            byte[] b = load(path);
            if (path.equals("index.html")) b = Page.adapt(new String(b, "UTF-8"), read(ctx.getAssets().open("app.js"))).getBytes("UTF-8");
            String mime = mimeOf(path);
            boolean text = mime.startsWith("text/") || mime.endsWith("javascript") || mime.endsWith("json");
            return new WebResourceResponse(mime, text ? "utf-8" : null, new ByteArrayInputStream(b));
        } catch (IOException e) {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
        }
    }

    static String pathOf(String url) {
        if (!owns(url)) return null;
        String p = url.substring(BASE.length());
        int i = p.indexOf('#'); if (i >= 0) p = p.substring(0, i);
        i = p.indexOf('?'); if (i >= 0) p = p.substring(0, i);
        if (p.isEmpty()) p = "index.html";
        if (!p.matches("[A-Za-z0-9_./-]+") || p.contains("..") || p.startsWith("/") || p.endsWith("/")) return null;
        return p;
    }

    private byte[] load(String path) throws IOException {
        File f = new File(dir, path);
        boolean pic = path.endsWith(".jpg") || path.endsWith(".png") || path.endsWith(".webp");
        if (pic) { byte[] b = local(f, path); if (b != null) return b; }   // 地圖圖片不會變，不用每次問
        if (System.currentTimeMillis() >= downUntil && online()) {
            try {
                byte[] b = fetch(path, f);
                if (b != null) return b;
            } catch (IOException e) {
                downUntil = System.currentTimeMillis() + 30000;   // 連不上時，同一次開啟的其他檔案不再一個一個等
            }
        }
        byte[] b = local(f, path);
        if (b == null) throw new IOException("no file " + path);
        return b;
    }

    private byte[] local(File f, String path) {
        try { if (f.isFile()) return bytes(new FileInputStream(f)); } catch (IOException e) { /* 改用內附的 */ }
        try { return bytes(ctx.getAssets().open("site/" + path)); } catch (IOException e) { return null; }
    }

    private byte[] fetch(String path, File f) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(BASE + path).openConnection();
        try {
            c.setConnectTimeout(4000); c.setReadTimeout(8000);
            c.setInstanceFollowRedirects(false); c.setUseCaches(false);
            String tag = f.isFile() ? etags.getString(path, null) : null;
            if (tag != null) c.setRequestProperty("If-None-Match", tag);
            int code = c.getResponseCode();
            if (code == 304) return bytes(new FileInputStream(f));
            if (code != 200) return null;
            byte[] b = bytes(c.getInputStream());
            if (path.equals("index.html") && !Page.looksComplete(new String(b, "UTF-8"))) return null;
            save(f, b);
            String e = c.getHeaderField("ETag");
            if (e != null) etags.edit().putString(path, e).apply(); else etags.edit().remove(path).apply();
            return b;
        } finally { c.disconnect(); }
    }

    private void save(File f, byte[] b) {
        File t = new File(f.getPath() + "." + Thread.currentThread().getId() + ".tmp");
        try {
            f.getParentFile().mkdirs();
            FileOutputStream o = new FileOutputStream(t);
            try { o.write(b); } finally { o.close(); }
            if (!t.renameTo(f)) t.delete();
        } catch (IOException e) { t.delete(); }
    }

    private boolean online() {
        try {
            ConnectivityManager m = (ConnectivityManager) ctx.getSystemService(Context.CONNECTIVITY_SERVICE);
            Network n = m.getActiveNetwork();
            NetworkCapabilities c = n == null ? null : m.getNetworkCapabilities(n);
            return c != null && c.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
        } catch (RuntimeException e) { return true; }
    }

    static String mimeOf(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "text/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".json")) return "application/json";
        if (p.endsWith(".jpg")) return "image/jpeg";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".webp")) return "image/webp";
        if (p.endsWith(".svg")) return "image/svg+xml";
        return "application/octet-stream";
    }

    static byte[] bytes(InputStream in) throws IOException {
        try {
            ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[16384]; int n;
            while ((n = in.read(b)) > 0) o.write(b, 0, n);
            return o.toByteArray();
        } finally { in.close(); }
    }
    static String read(InputStream in) throws IOException { return new String(bytes(in), "UTF-8"); }

    private static void wipe(File f) {
        File[] l = f.listFiles();
        if (l != null) for (File x : l) wipe(x);
        f.delete();
    }
}
