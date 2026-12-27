package com.priyanshusharan.campusiq.app

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.priyanshusharan.campusiq.reminders.ClassReminder
import kotlinx.datetime.TimeZone
import kotlinx.datetime.toInstant
import org.json.JSONArray
import org.json.JSONObject

private const val CHANNEL = "classes"
private const val ACTION = "com.priyanshusharan.campusiq.REMINDER"
private const val PLAN = "plan"

private class Planned(val at: Long, val title: String, val body: String)

/** Class reminders as alarms. The plan is also saved, because a phone forgets its alarms when it restarts. */
internal class Reminders(private val context: Context) {
    private val saved = context.getSharedPreferences("reminders", Context.MODE_PRIVATE)
    private val alarms = context.getSystemService(AlarmManager::class.java)

    fun replace(reminders: List<ClassReminder>) {
        cancelAll()
        val plan = reminders.map { Planned(it.at.toInstant(TimeZone.currentSystemDefault()).toEpochMilliseconds(), it.title, it.body) }
        saved.edit().putString(PLAN, JSONArray(plan.map { JSONObject().put("at", it.at).put("title", it.title).put("body", it.body) }).toString()).apply()
        schedule(plan)
    }

    /** After a restart or an update. */
    fun restore() = schedule(readPlan())

    private fun readPlan(): List<Planned> = JSONArray(saved.getString(PLAN, null) ?: "[]").let { list ->
        List(list.length()) { list.getJSONObject(it) }.map { Planned(it.getLong("at"), it.getString("title"), it.getString("body")) }
    }

    private fun intent(index: Int, item: Planned?) = PendingIntent.getBroadcast(
        context, index,
        Intent(ACTION).setClass(context, ReminderReceiver::class.java).putExtra("title", item?.title).putExtra("body", item?.body),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    private fun cancelAll() = readPlan().indices.forEach { alarms.cancel(intent(it, null)) }

    private fun schedule(plan: List<Planned>) {
        createChannel(context)
        val now = System.currentTimeMillis()
        plan.forEachIndexed { index, item ->
            if (item.at <= now) return@forEachIndexed
            // Without the student's permission for exact alarms, the phone may be a few minutes late.
            if (Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()) alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, item.at, intent(index, item))
            else alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, item.at, intent(index, item))
        }
    }
}

private fun createChannel(context: Context) {
    if (Build.VERSION.SDK_INT < 26) return
    val channel = NotificationChannel(CHANNEL, "Class reminders", NotificationManager.IMPORTANCE_HIGH).apply { vibrationPattern = longArrayOf(0, 250, 250, 250) }
    context.getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
}

/** Shows a reminder when its time has come, and plans them again when the phone has restarted or the app was updated. */
class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != ACTION) return Reminders(context).restore()
        if (Build.VERSION.SDK_INT >= 33 && ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return
        val open = context.packageManager.getLaunchIntentForPackage(context.packageName)
        val title = intent.getStringExtra("title")
        val notification = NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(context.resources.getIdentifier("notification", "drawable", context.packageName))
            .setColor(0xFF1C66CC.toInt())
            .setContentTitle(title)
            .setContentText(intent.getStringExtra("body"))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setDefaults(NotificationCompat.DEFAULT_SOUND)
            .setAutoCancel(true)
            .setContentIntent(open?.let { PendingIntent.getActivity(context, 0, it, PendingIntent.FLAG_IMMUTABLE) })
            .build()
        NotificationManagerCompat.from(context).notify(title.hashCode(), notification)
    }
}
