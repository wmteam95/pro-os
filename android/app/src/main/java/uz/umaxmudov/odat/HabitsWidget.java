package uz.umaxmudov.odat;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.view.View;
import android.widget.RemoteViews;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/** Bosh ekran widgeti: bugungi odatlar ro'yxati va bajarilganlar soni (faqat o'qiydi). */
public class HabitsWidget extends AppWidgetProvider {
    private static final int[] ROWS = { R.id.w_row1, R.id.w_row2, R.id.w_row3, R.id.w_row4, R.id.w_row5, R.id.w_row6 };

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        for (int id : ids) mgr.updateAppWidget(id, build(ctx));
    }

    public static void refresh(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, HabitsWidget.class));
        if (ids.length > 0) for (int id : ids) mgr.updateAppWidget(id, build(ctx));
    }

    private static RemoteViews build(Context ctx) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_habits);
        Intent open = new Intent(ctx, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        v.setOnClickPendingIntent(R.id.w_root, PendingIntent.getActivity(ctx, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));

        List<String[]> items = new ArrayList<>(); // [nom, rang, bajarildi(1/0)]
        int done = 0;
        try {
            SharedPreferences sp = ctx.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);
            String raw = sp.getString("odat-state-v1", null);
            if (raw != null) {
                JSONObject s = new JSONObject(raw);
                Calendar c = Calendar.getInstance();
                String key = String.format(Locale.US, "%04d-%02d-%02d", c.get(Calendar.YEAR), c.get(Calendar.MONTH) + 1, c.get(Calendar.DAY_OF_MONTH));
                int wd = (c.get(Calendar.DAY_OF_WEEK) + 5) % 7; // Du=0 ... Ya=6
                JSONObject checks = s.optJSONObject("checks");
                JSONObject today = checks != null ? checks.optJSONObject(key) : null;
                JSONArray hs = s.optJSONArray("habits");
                List<String[]> undone = new ArrayList<>(), ok = new ArrayList<>();
                for (int i = 0; hs != null && i < hs.length(); i++) {
                    JSONObject h = hs.getJSONObject(i);
                    if (h.optBoolean("archived")) continue;
                    JSONArray days = h.optJSONArray("days");
                    boolean sched = days == null;
                    for (int j = 0; days != null && j < days.length(); j++) if (days.optInt(j) == wd) sched = true;
                    if (!sched) continue;
                    boolean d = today != null && "d".equals(today.optString(h.optString("id")));
                    String[] it = { h.optString("name"), h.optString("color", "#ECECEE"), d ? "1" : "0" };
                    if (d) { done++; ok.add(it); } else undone.add(it);
                }
                items.addAll(undone); items.addAll(ok); // avval bajarilmaganlar
            }
        } catch (Exception e) { /* ma'lumot o'qilmadi */ }

        v.setTextViewText(R.id.w_count, items.isEmpty() ? "" : done + "/" + items.size());
        v.setViewVisibility(R.id.w_empty, items.isEmpty() ? View.VISIBLE : View.GONE);
        for (int i = 0; i < ROWS.length; i++) {
            if (i < items.size()) {
                String[] it = items.get(i);
                boolean d = "1".equals(it[2]);
                v.setViewVisibility(ROWS[i], View.VISIBLE);
                v.setTextViewText(ROWS[i], (d ? "✓  " : "○  ") + it[0]);
                int col;
                try { col = Color.parseColor(it[1]); } catch (Exception e) { col = Color.parseColor("#ECECEE"); }
                v.setTextColor(ROWS[i], d ? Color.parseColor("#6E6F77") : col);
            } else v.setViewVisibility(ROWS[i], View.GONE);
        }
        int more = items.size() - ROWS.length;
        v.setViewVisibility(R.id.w_more, more > 0 ? View.VISIBLE : View.GONE);
        v.setTextViewText(R.id.w_more, "+" + more + " ta yana");
        return v;
    }
}
