package tw.ff14.submarine;

import android.app.job.JobParameters;
import android.app.job.JobService;
import android.content.Context;
import android.util.Log;
import java.io.IOException;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import org.json.JSONException;
import org.json.JSONObject;

/** App 關著時，看雲端的船隊有沒有被別台裝置改過，有的話重設回港鬧鐘。只讀，不寫。 */
public class SyncJob extends JobService {
    static String DB = "https://final-fantasy-xiv-watre-default-rtdb.asia-southeast1.firebasedatabase.app/";
    private Thread run;

    @Override public boolean onStartJob(final JobParameters p) {
        if (MainActivity.visible || !Ships.sync(this)) return false;
        run = new Thread() { @Override public void run() {
            try { pull(SyncJob.this); } catch (Exception e) { Log.w("SyncJob", "pull", e); }
            jobFinished(p, false);
        } };
        run.start();
        return true;
    }
    @Override public boolean onStopJob(JobParameters p) { return false; }

    static void pull(Context c) throws IOException, JSONException {
        String id = Ships.uuid(c); if (id.isEmpty()) return;
        String user = "users/" + URLEncoder.encode(id, "UTF-8").replace("+", "%20");
        for (String kind : new String[] { "sub", "air" }) {
            String path = kind.equals("air") ? user + "/air" : user;
            String at = get(path + "/updatedAt.json");
            if (at.equals("null") || at.equals(Ships.seen(c, kind))) continue;   // 沒變過就不下載船隊
            String s = get(path + "/ships.json");
            if (!id.equals(Ships.uuid(c))) return;
            if (s.startsWith("{")) Ships.fromCloud(c, kind, new JSONObject(s), System.currentTimeMillis());
            Ships.setSeen(c, kind, at);
        }
    }
    private static String get(String path) throws IOException {
        HttpURLConnection h = (HttpURLConnection) new URL(DB + path).openConnection();
        try {
            h.setConnectTimeout(10000); h.setReadTimeout(15000); h.setUseCaches(false);
            if (h.getResponseCode() != 200) throw new IOException("HTTP " + h.getResponseCode());
            return SiteFiles.read(h.getInputStream()).trim();
        } finally { h.disconnect(); }
    }
}
