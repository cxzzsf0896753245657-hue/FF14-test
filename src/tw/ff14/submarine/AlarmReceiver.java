package tw.ff14.submarine;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class AlarmReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        long now = System.currentTimeMillis();
        Ships.due(c, now); Ships.schedule(c, now);
    }
}
