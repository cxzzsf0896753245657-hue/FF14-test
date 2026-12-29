package tw.ff14.submarine;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** 重開機、App 更新、改時間後，Android 會清掉或打亂鬧鐘，這裡重新設。 */
public class BootReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        long now = System.currentTimeMillis();
        Ships.due(c, now); Ships.schedule(c, now); Ships.scheduleSync(c);
    }
}
