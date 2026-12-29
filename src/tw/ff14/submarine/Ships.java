package tw.ff14.submarine;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.util.Log;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** 記住每艘船的回港時間，並交給 Android 的鬧鐘在那一刻跳通知。App 關掉、手機重開機都有效。 */
final class Ships {
    static final String CHANNEL = "return";
    static final long HOUR = 3600000L, DAY = 24 * HOUR;
    private static final int JOB = 14;

    static final class Ship {
        String kind, id, name; long end, t; boolean polled;
        String slot() { return kind + "|" + id; }
        String key() { return kind + "|" + id + "|" + end; }
    }

    private static SharedPreferences sp(Context c) { return c.getSharedPreferences("ships", Context.MODE_PRIVATE); }

    static synchronized List<Ship> list(Context c) {
        List<Ship> out = new ArrayList<Ship>();
        try {
            JSONArray a = new JSONArray(sp(c).getString("list", "[]"));
            for (int i = 0; i < a.length(); i++) {
                JSONObject o = a.getJSONObject(i); Ship s = new Ship();
                s.kind = o.getString("k"); s.id = o.getString("id"); s.name = o.optString("n");
                s.end = o.getLong("e"); s.t = o.optLong("t"); s.polled = o.optBoolean("p");
                out.add(s);
            }
        } catch (JSONException e) { Log.w("Ships", "list", e); }
        return out;
    }
    private static Set<String> fired(Context c) { return new HashSet<String>(sp(c).getStringSet("fired", new HashSet<String>())); }

    private static void save(Context c, List<Ship> l, Set<String> fired) {
        JSONArray a = new JSONArray(); Set<String> keep = new HashSet<String>();
        try {
            for (Ship s : l) {
                a.put(new JSONObject().put("k", s.kind).put("id", s.id).put("n", s.name).put("e", s.end).put("t", s.t).put("p", s.polled));
                if (fired.contains(s.key())) keep.add(s.key());
            }
        } catch (JSONException e) { throw new IllegalStateException(e); }
        sp(c).edit().putString("list", a.toString()).putStringSet("fired", keep).apply();
    }

    static boolean on(Context c) { return sp(c).getBoolean("on", true); }
    static String uuid(Context c) { return sp(c).getString("uuid", ""); }
    static boolean sync(Context c) { return sp(c).getBoolean("sync", false) && !uuid(c).isEmpty(); }
    static String seen(Context c, String kind) { return sp(c).getString("seen_" + kind, ""); }
    static void setSeen(Context c, String kind, String v) { sp(c).edit().putString("seen_" + kind, v).apply(); }

    /** 網頁回報目前的船隊（開著 App 時每次有變動都會來）。 */
    static synchronized void fromPage(Context c, String json, long now) throws JSONException {
        JSONObject o = new JSONObject(json);
        String uuid = o.optString("uuid", "");
        boolean sameUser = uuid.equals(uuid(c));
        SharedPreferences.Editor ed = sp(c).edit().putBoolean("on", o.optBoolean("on", true)).putBoolean("sync", o.optBoolean("sync")).putString("uuid", uuid);
        if (!sameUser) ed.remove("seen_sub").remove("seen_air");
        ed.apply();

        Map<String, Ship> old = new HashMap<String, Ship>(); Set<String> oldKeys = new HashSet<String>();
        for (Ship s : list(c)) { old.put(s.slot(), s); oldKeys.add(s.key()); }
        Set<String> fired = fired(c); List<Ship> l = new ArrayList<Ship>();
        JSONArray a = o.getJSONArray("ships");
        for (int i = 0; i < a.length(); i++) {
            JSONObject x = a.getJSONObject(i); Ship s = new Ship();
            s.kind = x.getString("k"); s.id = x.getString("id"); s.name = x.optString("n"); s.end = x.optLong("e"); s.t = x.optLong("t");
            if (s.end <= 0) continue;
            // 背景已經從雲端拿到較新的資料、網頁還沒跟上時，先不要退回舊的
            Ship p = old.get(s.slot());
            if (sameUser && p != null && p.polled && p.t > s.t) s = p;
            if (s.end <= now && !oldKeys.contains(s.key())) fired.add(s.key());   // 看到時早就回港了，不用再提醒
            l.add(s);
        }
        save(c, l, fired);
        due(c, now); schedule(c, now); scheduleSync(c);
    }

    /** 背景從雲端拿到的船（別台裝置改的）。格式和網站相同：{船id: {t, d:'船的 JSON'} 或 {t, x:1}} */
    static synchronized void fromCloud(Context c, String kind, JSONObject ships, long now) {
        Map<String, Ship> m = new java.util.LinkedHashMap<String, Ship>(); Set<String> oldKeys = new HashSet<String>();
        for (Ship s : list(c)) { m.put(s.slot(), s); oldKeys.add(s.key()); }
        Set<String> fired = fired(c);
        for (Iterator<String> it = ships.keys(); it.hasNext(); ) {
            String id = it.next(); JSONObject e = ships.optJSONObject(id); if (e == null) continue;
            long t = e.optLong("t"); String slot = kind + "|" + id; Ship p = m.get(slot);
            if (p != null && p.t > t) continue;
            if (e.has("x")) { m.remove(slot); continue; }
            try {
                JSONObject d = new JSONObject(e.getString("d")); Ship s = new Ship();
                s.kind = kind; s.id = id; s.name = d.optString("name"); s.end = (long) d.optDouble("endTime", 0); s.t = t; s.polled = true;
                if (s.end <= 0) { m.remove(slot); continue; }
                if (s.end <= now - HOUR && !oldKeys.contains(s.key())) fired.add(s.key());
                m.put(slot, s);
            } catch (JSONException x) { /* 這一筆壞了就跳過，其他船照常 */ }
        }
        save(c, new ArrayList<Ship>(m.values()), fired);
        due(c, now); schedule(c, now);
    }

    /** 已經回港、還沒提醒過的船：合成一則通知。 */
    static synchronized void due(Context c, long now) {
        List<Ship> l = list(c), hit = new ArrayList<Ship>(); Set<String> fired = fired(c); boolean any = false;
        for (Ship s : l) if (s.end <= now + 300 && fired.add(s.key())) { any = true; if (s.end > now - DAY) hit.add(s); }
        if (!any) return;
        save(c, l, fired);
        if (hit.isEmpty() || !on(c)) return;
        String[] t = words(hit);
        post(c, hit.get(0).key(), t[0], t[1], hit.get(0).end);
    }

    static String[] words(List<Ship> hit) {
        boolean sub = false, air = false; StringBuilder names = new StringBuilder();
        for (Ship s : hit) { if ("air".equals(s.kind)) air = true; else sub = true; if (names.length() > 0) names.append("、"); names.append(s.name); }
        String label = sub && air ? "船" : air ? "飛空艇" : "潛水艇";
        if (hit.size() == 1) return new String[] { label + "回港通知", names + " 已經回到港口了！" };
        return new String[] { hit.size() + " 艘" + label + "回港了", names.toString() };
    }

    static void channel(Context c) {
        NotificationChannel ch = new NotificationChannel(CHANNEL, "回港提醒", NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription("潛水艇、飛空艇回港時提醒"); ch.enableVibration(true);
        ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).createNotificationChannel(ch);
    }

    static void post(Context c, String tag, String title, String body, long when) {
        channel(c);
        PendingIntent open = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder b = new Notification.Builder(c, CHANNEL).setSmallIcon(R.drawable.ic_stat).setColor(0xff8b7cf6)
            .setContentTitle(title).setContentText(body).setStyle(new Notification.BigTextStyle().bigText(body))
            .setContentIntent(open).setAutoCancel(true).setWhen(when).setShowWhen(true).setCategory(Notification.CATEGORY_ALARM);
        // App 正開著時網頁自己會響，通知就不再出聲
        if (MainActivity.visible) b.setGroup("quiet").setGroupAlertBehavior(Notification.GROUP_ALERT_SUMMARY);
        try { ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).notify(tag, 1, b.build()); }
        catch (SecurityException e) { Log.w("Ships", "notify", e); }
    }

    /** 只設下一艘要回港的鬧鐘，響了再設下一個。 */
    static synchronized void schedule(Context c, long now) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent pi = PendingIntent.getBroadcast(c, 0, new Intent(c, AlarmReceiver.class), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        long next = Long.MAX_VALUE; Set<String> fired = fired(c);
        for (Ship s : list(c)) if (!fired.contains(s.key()) && s.end < next) next = s.end;
        if (next == Long.MAX_VALUE || !on(c)) { am.cancel(pi); return; }
        next = Math.max(next, now + 100);
        if (Build.VERSION.SDK_INT < 31) {
            // Android 11 以前，不常打開的 App 一般鬧鐘會被系統延後（最久一天）；只有「鬧鐘時鐘」這種不會
            PendingIntent open = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            am.setAlarmClock(new AlarmManager.AlarmClockInfo(next, open), pi);
        } else if (am.canScheduleExactAlarms()) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, pi);
        else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, pi);
    }

    /** 有開雲端同步時，大約每 15 分鐘看一次別台裝置有沒有改（一般網路請求，不佔即時連線）。 */
    static void scheduleSync(Context c) {
        JobScheduler js = (JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE);
        if (!sync(c) || !on(c)) { js.cancel(JOB); return; }
        if (js.getPendingJob(JOB) != null) return;
        js.schedule(new JobInfo.Builder(JOB, new ComponentName(c, SyncJob.class)).setPeriodic(15 * 60000L)
            .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true).build());
    }
    private Ships() {}
}
