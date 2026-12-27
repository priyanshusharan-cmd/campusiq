package com.priyanshusharan.campusiq.schedule

import com.priyanshusharan.campusiq.model.DayEvent
import com.priyanshusharan.campusiq.model.SemesterBounds
import com.priyanshusharan.campusiq.model.TimeSlot
import com.priyanshusharan.campusiq.model.TimetableEntry
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.LocalTime
import kotlinx.datetime.atTime

/** The one place that decides which classes happen on a date, and when they are over. */

/** Day events by date, "YYYY-MM-DD". */
typealias DayEvents = Map<String, DayEvent>

fun hasClassEnded(slot: TimeSlot, date: String, now: LocalDateTime): Boolean {
    val day = parseDate(date) ?: return false
    val end = slot.toMinutes().end
    val endsAt = day.plusDays(end / MINUTES_PER_DAY).atTime(LocalTime(end % MINUTES_PER_DAY / 60, end % 60))
    return endsAt <= now
}

// Dates in this form sort as text.
private fun SemesterBounds.contains(date: String): Boolean =
    (start.isNullOrEmpty() || date >= start) && (end.isNullOrEmpty() || date <= end)

/** Weekly classes that moved to another day are kept only for the weeks before. */
val TimetableEntry.isOngoing: Boolean get() = endsOn.isNullOrEmpty()

val TimetableEntry.isWeekly: Boolean get() = date.isNullOrEmpty()

private fun TimetableEntry.takesPlaceOn(on: String, day: Int?): Boolean {
    if (!isWeekly) return date == on
    if (dayOfWeek != day || (!startsOn.isNullOrEmpty() && on < startsOn)) return false
    return endsOn.isNullOrEmpty() || on <= endsOn
}

/** The recurring classes of a weekday, without one-off extra classes. */
fun weeklyClasses(entries: List<TimetableEntry>, day: Int): List<TimetableEntry> =
    entries.filter { it.isWeekly && it.isOngoing && it.dayOfWeek == day }.sortedWith(byStartTime)

/**
 * Classes on one date: its weekly classes plus extra classes dated that day, in time order.
 * Leave out `events` to include the classes that a holiday replaces.
 */
fun classesOnDate(
    entries: List<TimetableEntry>,
    date: String,
    semester: SemesterBounds? = null,
    events: DayEvents = emptyMap(),
): List<TimetableEntry> {
    if (date in events || semester?.contains(date) == false) return emptyList()
    val day = parseDate(date)?.dayIndex
    return entries.filter { it.takesPlaceOn(date, day) }.sortedWith(byStartTime)
}

data class ClassOccurrence(val date: String, val entry: TimetableEntry)

/**
 * Every class from the semester start through today, oldest first.
 * Without a semester start date, counting begins on the 1st of this month.
 */
fun classesToDate(
    entries: List<TimetableEntry>,
    now: LocalDateTime,
    semester: SemesterBounds? = null,
    events: DayEvents = emptyMap(),
): List<ClassOccurrence> {
    val from = if (semester?.start.isNullOrEmpty()) LocalDate(now.year, now.month, 1) else parseDate(semester.start)
    val until = if (semester?.end.isNullOrEmpty()) now.date else parseDate(semester.end)
    // A saved date that cannot be read counts no classes, rather than wrong ones.
    if (from == null || until == null) return emptyList()
    return datesBetween(from, minOf(until, now.date)).flatMap { day ->
        classesOnDate(entries, day.toString(), semester, events).map { ClassOccurrence(day.toString(), it) }
    }.toList()
}

private fun datesBetween(first: LocalDate, last: LocalDate): Sequence<LocalDate> =
    generateSequence(first) { it.plusDays(1) }.takeWhile { it <= last }

/** Where a student is in the day. */
data class DayStatus<out T : TimeSlot>(
    /** The class in progress. */
    val current: T?,
    /** The next class to start. */
    val next: T?,
    val minutesToNext: Int?,
    /** Minutes until the current class ends. */
    val minutesLeft: Int?,
    /** How many classes are not over yet, counting the current one. */
    val remaining: Int,
    /** How many classes are over. */
    val done: Int,
)

/** `classes` are one date's classes in time order; `minute` counts from midnight. */
fun <T : TimeSlot> dayStatus(classes: List<T>, minute: Int): DayStatus<T> {
    val slots = classes.map { it to it.toMinutes() }
    val current = slots.find { (_, range) -> minute >= range.start && minute < range.end }
    val next = slots.find { (_, range) -> range.start > minute }
    val done = slots.count { (_, range) -> range.end <= minute }
    return DayStatus(
        current = current?.first,
        next = next?.first,
        minutesToNext = next?.let { it.second.start - minute },
        minutesLeft = current?.let { it.second.end - minute },
        remaining = slots.size - done,
        done = done,
    )
}
