package com.priyanshusharan.campusiq.reminders

import com.priyanshusharan.campusiq.data.AppData
import com.priyanshusharan.campusiq.model.AttendanceStatus
import com.priyanshusharan.campusiq.model.ClassType
import com.priyanshusharan.campusiq.schedule.classesOnDate
import com.priyanshusharan.campusiq.schedule.plusDays
import com.priyanshusharan.campusiq.schedule.timeToMinutes
import com.priyanshusharan.campusiq.schedule.toMinuteTime
import kotlinx.datetime.LocalDateTime

/** iPhones keep at most 64 planned notifications. */
const val MAX_REMINDERS = 60

/** How far ahead to look when there are few classes. The plan moves on each time the app opens. */
private const val DAYS_AHEAD = 56

data class ClassReminder(val entryId: String, val at: LocalDateTime, val title: String, val body: String)

/**
 * The reminders for the classes that will really take place, soonest first.
 * Each has its own date. A reminder that repeats every week would also come on holidays and after the semester.
 */
fun AppData.planReminders(now: LocalDateTime): List<ClassReminder> {
    if (!settings.classReminders) return emptyList()
    val minutes = settings.reminderMinutesBefore
    val names = activeSubjects.associate { it.id to it.name }
    // Marked ahead of time as cancelled, or as one the student will skip.
    val notGoing = attendance.filter { it.status != AttendanceStatus.PRESENT }.mapTo(mutableSetOf()) { it.timetableEntryId to it.date }
    return (0 until DAYS_AHEAD).asSequence().map { now.date.plusDays(it) }.flatMap { day ->
        classesOnDate(timetable, day.toString(), profile?.bounds, events).mapNotNull { entry ->
            val name = names[entry.subjectId] ?: return@mapNotNull null
            val at = toMinuteTime(day, timeToMinutes(entry.startTime) - minutes)
            if (at <= now || (entry.id to day.toString()) in notGoing) return@mapNotNull null
            val kind = if (entry.type == ClassType.LAB) "lab" else "class"
            ClassReminder(entry.id, at, "$name in $minutes minutes", "Your $kind is about to start${if (entry.room.isEmpty()) "" else " in ${entry.room}"}.")
        }
    }.sortedBy { it.at }.take(MAX_REMINDERS).toList()
}
