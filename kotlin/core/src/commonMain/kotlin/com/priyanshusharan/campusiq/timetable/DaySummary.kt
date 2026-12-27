package com.priyanshusharan.campusiq.timetable

import com.priyanshusharan.campusiq.attendance.AttendanceSources
import com.priyanshusharan.campusiq.attendance.DayMark
import com.priyanshusharan.campusiq.attendance.unmarkedClasses
import com.priyanshusharan.campusiq.data.AppData
import com.priyanshusharan.campusiq.data.markHoliday
import com.priyanshusharan.campusiq.data.markWholeDay
import com.priyanshusharan.campusiq.model.AttendanceRecord
import com.priyanshusharan.campusiq.model.AttendanceStatus
import com.priyanshusharan.campusiq.model.DayEvent
import com.priyanshusharan.campusiq.schedule.classesOnDate
import com.priyanshusharan.campusiq.text.countOf
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime

/** What is saved for one day of this semester. */
data class DaySummary(
    val event: DayEvent?,
    /** Scheduled classes, including those a holiday replaces. */
    val classes: Int,
    val records: List<AttendanceRecord>,
)

private val AppData.activeIds: Set<String> get() = activeSubjects.mapTo(mutableSetOf()) { it.id }

fun AppData.summarizeDay(date: String): DaySummary {
    val ids = activeIds
    return DaySummary(
        event = events[date],
        classes = classesOnDate(timetable, date, profile?.bounds).count { it.subjectId in ids },
        records = attendance.filter { it.date == date && it.subjectId in ids },
    )
}

private fun markOf(statuses: Set<AttendanceStatus?>): DayMark {
    // Null stands for a class nobody marked, which counts as attended.
    val attended = AttendanceStatus.PRESENT in statuses || null in statuses
    return when {
        attended && AttendanceStatus.ABSENT in statuses -> DayMark.MIXED
        AttendanceStatus.PRESENT in statuses -> DayMark.PRESENT
        AttendanceStatus.ABSENT in statuses -> DayMark.ABSENT
        null in statuses -> DayMark.ASSUMED
        AttendanceStatus.CANCELLED in statuses -> DayMark.CANCELLED
        else -> DayMark.HOLIDAY
    }
}

/** The calendar status of every date that has one. */
fun AppData.monthMarks(now: LocalDateTime): Map<String, DayMark> {
    val ids = activeIds
    val sources = AttendanceSources(now, timetable, attendance, events, profile?.bounds)
    val byDate = mutableMapOf<String, MutableSet<AttendanceStatus?>>()
    attendance.filter { it.subjectId in ids }.forEach { byDate.getOrPut(it.date, ::mutableSetOf) += it.status }
    ids.forEach { id -> unmarkedClasses(id, sources).forEach { byDate.getOrPut(it.date, ::mutableSetOf) += null } }
    return byDate.mapValues { markOf(it.value) } + events.mapValues { DayMark.HOLIDAY }
}

private fun classes(count: Int) = countOf(count, "class", "classes")

/** What is saved for a day, in one or two short sentences. */
fun DaySummary.describe(isPast: Boolean): String {
    if (event != null) return "Holiday." + if (classes > 0) " The ${classes(classes)} on this day ${if (classes == 1) "doesn't" else "don't"} count." else ""
    if (records.isEmpty()) {
        if (classes == 0) return "No Classes on This Day"
        return classes(classes) + if (isPast) ", Not Marked. They are counted as Attended." else ""
    }
    val attended = records.count { it.status == AttendanceStatus.PRESENT }
    val missed = records.count { it.status == AttendanceStatus.ABSENT }
    return listOf(attended to "Attended", missed to "Missed", records.size - attended - missed to "Cancelled", classes - records.size to "Not Marked")
        .filter { it.first > 0 }.joinToString(", ") { (count, name) -> "$count $name" }
}

/** What a student can mark a whole day as. A day still to come cannot have been attended. */
fun DaySummary.choices(date: LocalDate, today: LocalDate): List<AttendanceStatus> = when {
    classes == 0 -> listOf(AttendanceStatus.HOLIDAY)
    date > today -> AttendanceStatus.entries - AttendanceStatus.PRESENT
    else -> AttendanceStatus.entries
}

/** The one mark that every class of the day has, or null when they differ or some are not marked. */
val DaySummary.status: AttendanceStatus?
    get() {
        if (event != null) return AttendanceStatus.HOLIDAY
        val first = records.firstOrNull()?.status ?: return null
        return first.takeIf { records.size >= classes && records.all { it.status == first } }
    }

/** Marks a whole day at once. Null removes its marks. */
fun AppData.changeDay(date: String, status: AttendanceStatus?): AppData {
    if (status == AttendanceStatus.HOLIDAY) return markHoliday(date)
    val open = copy(events = events - date)
    if (status != null) return open.markWholeDay(date, status)
    val ids = activeIds
    return open.copy(attendance = attendance.filter { it.date != date || it.subjectId !in ids })
}

/** The confirmation after changing a whole day. */
fun describeDayChange(status: AttendanceStatus?): String = when (status) {
    AttendanceStatus.PRESENT -> "All marked as attended"
    AttendanceStatus.ABSENT -> "All marked as missed"
    AttendanceStatus.CANCELLED -> "All marked as cancelled"
    AttendanceStatus.HOLIDAY -> "Marked as a holiday"
    null -> "Marks removed"
}
