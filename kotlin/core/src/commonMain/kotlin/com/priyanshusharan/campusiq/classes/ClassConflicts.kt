package com.priyanshusharan.campusiq.classes

import com.priyanshusharan.campusiq.model.AttendanceRecord
import com.priyanshusharan.campusiq.model.AttendanceStatus
import com.priyanshusharan.campusiq.model.TimeSlot
import com.priyanshusharan.campusiq.model.TimetableEntry
import com.priyanshusharan.campusiq.schedule.dayIndex
import com.priyanshusharan.campusiq.schedule.isOngoing
import com.priyanshusharan.campusiq.schedule.isWeekly
import com.priyanshusharan.campusiq.schedule.parseDate
import com.priyanshusharan.campusiq.schedule.toMinuteRange

/** When a class happens: every week on `day`, or once on `date`. */
data class ClassTiming(val day: Int?, val date: String?, override val startTime: String, override val endTime: String) : TimeSlot

private fun dayOf(date: String?): Int? = date?.let(::parseDate)?.dayIndex

private fun isCalledOff(entryId: String, date: String, records: List<AttendanceRecord>) = records.any {
    it.timetableEntryId == entryId && it.date == date && (it.status == AttendanceStatus.CANCELLED || it.status == AttendanceStatus.HOLIDAY)
}

private const val WEEKLY = "weekly"

/** The date two classes would share, "weekly" when they meet every week, or null when they never do. */
private fun sharedDay(timing: ClassTiming, entry: TimetableEntry, today: String): String? {
    if (timing.date != null) {
        val takesPlace = if (entry.isWeekly) entry.dayOfWeek == dayOf(timing.date) else entry.date == timing.date
        return timing.date.takeIf { takesPlace }
    }
    if (entry.isWeekly) return WEEKLY.takeIf { entry.dayOfWeek == timing.day }
    // A one-off class that is already over cannot clash with next week's classes.
    return entry.date?.takeIf { it >= today && dayOf(it) == timing.day }
}

/**
 * The first saved class that would run at the same time on a day both take place. `entries` are this semester's only:
 * students cannot see older ones, so those must not get in the way.
 */
fun findConflict(
    timing: ClassTiming,
    entries: List<TimetableEntry>,
    records: List<AttendanceRecord>,
    collegeHours: TimeSlot,
    today: String,
    editingId: String? = null,
): TimetableEntry? {
    val range = toMinuteRange(timing, collegeHours)
    return entries.find { entry ->
        if (entry.id == editingId || !entry.isOngoing || !range.overlaps(toMinuteRange(entry, collegeHours))) return@find false
        val day = sharedDay(timing, entry, today) ?: return@find false
        day == WEEKLY || (!isCalledOff(entry.id, day, records) && (editingId == null || !isCalledOff(editingId, day, records)))
    }
}
