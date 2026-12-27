package com.priyanshusharan.campusiq.today

import com.priyanshusharan.campusiq.attendance.Answer
import com.priyanshusharan.campusiq.model.DayEvent
import com.priyanshusharan.campusiq.model.SubjectClass
import com.priyanshusharan.campusiq.model.TimeSlot
import com.priyanshusharan.campusiq.schedule.DayStatus
import com.priyanshusharan.campusiq.schedule.dayName
import com.priyanshusharan.campusiq.schedule.formatShortTime
import com.priyanshusharan.campusiq.schedule.formatTime
import com.priyanshusharan.campusiq.schedule.minuteOfDay
import com.priyanshusharan.campusiq.schedule.timeToMinutes
import com.priyanshusharan.campusiq.schedule.toShortTextWithDay
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.daysUntil

/** The next day with classes after today. */
data class UpcomingDay(val date: LocalDate, val classes: List<SubjectClass>)

/** Up to this many minutes ahead, counting down is clearer than a clock time. */
private const val COUNTDOWN_LIMIT = 90
private const val NBSP = '\u00a0'

private fun inRoom(room: String) = if (room.isBlank()) "" else ", ${room.trim()}"

/** Non-breaking spaces keep the number and its unit on one line. */
fun formatMinutes(minutes: Int): String {
    if (minutes < 60) return "$minutes$NBSP${if (minutes == 1) "minute" else "minutes"}"
    val hours = "${minutes / 60}${NBSP}h"
    return if (minutes % 60 == 0) hours else "$hours$NBSP${minutes % 60}${NBSP}min"
}

fun describeDay(date: LocalDate, today: LocalDate): String = when (val ahead = today.daysUntil(date)) {
    0 -> "Today"
    1 -> "Tomorrow"
    else -> if (ahead < 7) date.dayName else date.toShortTextWithDay()
}

private fun describeUpcoming(upcoming: UpcomingDay?, today: LocalDate): String =
    if (upcoming == null) "No more classes this week"
    else "${describeDay(upcoming.date, today)} starts at ${formatTime(upcoming.classes.first().startTime)}"

/** The first thing a student reads: what is happening, or what comes next. */
fun headline(status: DayStatus<SubjectClass>, totalToday: Int, today: LocalDate, upcoming: UpcomingDay?, event: DayEvent? = null): Answer {
    val (current, next, minutesToNext, minutesLeft) = status
    return when {
        event == DayEvent.HOLIDAY -> Answer("It's a Holiday", describeUpcoming(upcoming, today))
        current != null && minutesLeft != null ->
            Answer("${current.subject.name} Now", "Ends in ${formatMinutes(minutesLeft)}${inRoom(current.entry.room)}")
        next != null && minutesToNext != null ->
            if (minutesToNext <= COUNTDOWN_LIMIT) {
                Answer("${next.subject.name} in$NBSP${formatMinutes(minutesToNext)}", "${formatShortTime(next.startTime)}${inRoom(next.entry.room)}")
            } else {
                Answer("${next.subject.name} at ${formatTime(next.startTime)}", "In ${formatMinutes(minutesToNext)}${inRoom(next.entry.room)}")
            }
        else -> Answer(if (totalToday > 0) "Done for Today" else "No Classes Today", describeUpcoming(upcoming, today))
    }
}

enum class SkyMode { DAY, EVENING, NIGHT }

fun skyMode(now: LocalDateTime): SkyMode = when (now.hour) {
    in 6..16 -> SkyMode.DAY
    17, 18 -> SkyMode.EVENING
    else -> SkyMode.NIGHT
}

/** Half an hour of sky before the first class and after the last one. */
private const val MARGIN_MINUTES = 30

/** Where the sun and each class start are along the college day, from 0 to 1. */
data class SunPosition(val sun: Double, val stops: List<Double>)

/** Null without classes. */
fun sunPosition(classes: List<TimeSlot>, now: LocalDateTime): SunPosition? {
    if (classes.isEmpty()) return null
    val starts = classes.map { timeToMinutes(it.startTime) }
    val first = starts.min() - MARGIN_MINUTES
    val last = (classes.map { timeToMinutes(it.endTime) } + starts).max() + MARGIN_MINUTES
    fun place(minute: Int) = ((minute - first).toDouble() / (last - first)).coerceIn(0.0, 1.0)
    return SunPosition(place(now.minuteOfDay), starts.map(::place))
}
