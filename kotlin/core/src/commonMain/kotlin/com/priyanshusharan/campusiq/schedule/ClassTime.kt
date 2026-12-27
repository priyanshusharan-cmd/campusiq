package com.priyanshusharan.campusiq.schedule

import com.priyanshusharan.campusiq.model.Hours
import com.priyanshusharan.campusiq.model.TimeSlot
import com.priyanshusharan.campusiq.text.leadingWholeNumber
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.LocalTime

internal const val MINUTES_PER_DAY = 24 * 60
private const val DEFAULT_LENGTH = 60

/** A longer gap means the old times were a mistake, so it is not worth keeping. */
private const val LONGEST_CLASS = 12 * 60
private val TWELVE_HOUR_TIME = Regex("""^(\d{1,2}):?(\d{2})?\s*([AP]M)$""", RegexOption.IGNORE_CASE)

/** Minutes after midnight for "09:00", "9:00" or "9:00 PM". Unreadable text counts as midnight. */
fun timeToMinutes(time: String): Int {
    val text = time.trim()
    TWELVE_HOUR_TIME.find(text)?.destructured?.let { (hours, minutes, period) ->
        val afternoon = if (period.uppercase() == "PM") 12 else 0
        return (hours.toInt() % 12 + afternoon) * 60 + (minutes.toIntOrNull() ?: 0)
    }
    val parts = text.split(':').map { leadingWholeNumber(it) ?: 0 }
    return parts[0] * 60 + (parts.getOrNull(1) ?: 0)
}

/** Compares by clock time, because "9:00" sorts after "10:00" as text. */
val byStartTime: Comparator<TimeSlot> = compareBy { timeToMinutes(it.startTime) }

/** Minutes after midnight. */
data class MinuteRange(val start: Int, val end: Int) {
    fun overlaps(other: MinuteRange): Boolean = start < other.end && other.start < end
}

/** An end earlier than the start falls on the next day. */
internal fun TimeSlot.toMinutes(): MinuteRange {
    val start = timeToMinutes(startTime)
    val end = timeToMinutes(endTime)
    return MinuteRange(start, if (end < start) end + MINUTES_PER_DAY else end)
}

/**
 * A class in minutes after midnight. When the college day runs past midnight, the hours after it
 * count on from 24:00, so 1:00 AM comes after 11:00 PM.
 */
fun toMinuteRange(slot: TimeSlot, collegeHours: TimeSlot): MinuteRange {
    val opens = timeToMinutes(collegeHours.startTime)
    val closes = timeToMinutes(collegeHours.endTime)
    val (start, end) = slot.toMinutes()
    val shift = if (closes < opens && start < closes) MINUTES_PER_DAY else 0
    return MinuteRange(start + shift, end + shift)
}

/** The date a college day belongs to. After midnight, an overnight college is still on yesterday's classes. */
fun collegeDate(now: LocalDateTime, collegeHours: TimeSlot): LocalDate {
    val opens = timeToMinutes(collegeHours.startTime)
    val closes = timeToMinutes(collegeHours.endTime)
    return if (closes < opens && now.minuteOfDay < closes) now.date.plusDays(-1) else now.date
}

val LocalDateTime.minuteOfDay: Int get() = hour * 60 + minute

/** "09:30" for 570. Minutes past 24:00 wrap to the next morning. */
fun toTimeText(minutes: Int): String {
    val wrapped = minutes.mod(MINUTES_PER_DAY)
    return "${twoDigits(wrapped / 60)}:${twoDigits(wrapped % 60)}"
}

private fun twoDigits(value: Int) = value.toString().padStart(2, '0')

/** "2:05 PM" */
fun formatTime(time: String): String {
    val total = timeToMinutes(time)
    val hours = total / 60
    val shown = if (hours % 12 == 0) 12 else hours % 12
    return "$shown:${twoDigits(total % 60)} ${if (hours >= 12) "PM" else "AM"}"
}

/** "14:00" as "2:00", for lists where the order makes morning or afternoon obvious. */
fun formatShortTime(time: String): String = formatTime(time).substringBefore(' ')

/** "9:00 – 10:00 AM", or "11:00 AM – 12:00 PM" when the halves of the day differ. */
fun formatTimeRange(slot: TimeSlot): String {
    val start = formatTime(slot.startTime)
    val end = formatTime(slot.endTime)
    return "${if (start.takeLast(2) == end.takeLast(2)) start.dropLast(3) else start} – $end"
}

/** "9:00 – 10:00", for lists and timelines where the order of the day is clear. */
fun formatShortTimeRange(slot: TimeSlot): String = "${formatShortTime(slot.startTime)} – ${formatShortTime(slot.endTime)}"

/** Moves the start of a class and keeps its length, or makes it an hour long when it had none. */
fun moveStart(slot: TimeSlot, nextStart: String): Hours {
    if (nextStart.isEmpty()) return Hours("", slot.endTime)
    val hasLength = slot.startTime.isNotEmpty() && slot.endTime.isNotEmpty()
    val length = if (hasLength) (timeToMinutes(slot.endTime) - timeToMinutes(slot.startTime) + MINUTES_PER_DAY) % MINUTES_PER_DAY else 0
    val keptLength = if (length in 1..LONGEST_CLASS) length else DEFAULT_LENGTH
    return Hours(nextStart, toTimeText(timeToMinutes(nextStart) + keptLength))
}

/** Whether a class fits inside the college day, which may itself run past midnight. */
fun isWithinHours(slot: TimeSlot, hours: TimeSlot): Boolean {
    val day = hours.toMinutes()
    val (start, end) = slot.toMinutes()
    val shift = if (start < day.start) MINUTES_PER_DAY else 0
    return end + shift <= day.end
}

/** A minute counted from the start of a day, which may fall on the day before or after. */
fun toMinuteTime(day: LocalDate, minute: Int): LocalDateTime {
    val time = minute.mod(MINUTES_PER_DAY)
    return LocalDateTime(day.plusDays(minute.floorDiv(MINUTES_PER_DAY)), LocalTime(time / 60, time % 60))
}
