package com.priyanshusharan.campusiq.schedule

import kotlin.time.Clock
import kotlin.time.Instant
import kotlinx.datetime.DateTimeUnit
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.TimeZoneContext
import kotlinx.datetime.isoDayNumber
import kotlinx.datetime.number
import kotlinx.datetime.plus
import kotlinx.datetime.toLocalDateTime

private val DAY_NAMES = listOf("Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday")
private val MONTH_NAMES = listOf("January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December")

val LocalDate.dayName: String get() = DAY_NAMES[dayIndex]
val LocalDate.monthName: String get() = MONTH_NAMES[month.number - 1]

/** Monday is 0. */
val LocalDate.dayIndex: Int get() = dayOfWeek.isoDayNumber - 1

/** The time where the student is. */
fun localNow(): LocalDateTime = Clock.System.now().toLocalDateTime(TimeZoneContext.System.currentTimeZone())

/** Reads "2026-12-22", or a full time such as "2026-12-22T09:30:00.000Z". Null when it is neither. */
fun parseDate(text: String): LocalDate? = when {
    text.length == 10 -> LocalDate.Formats.ISO.parseOrNull(text)
    'T' !in text -> null
    else -> runCatching { Instant.parse(text).toLocalDateTime(TimeZoneContext.System.currentTimeZone()).date }
        .recoverCatching { LocalDateTime.parse(text).date }
        .getOrNull()
}

/** Whether text is a calendar date such as "2026-12-22". Rejects dates that do not exist, like 31 February. */
fun isRealDate(text: String?): Boolean = text != null && text.length == 10 && parseDate(text) != null

fun LocalDate.plusDays(days: Int): LocalDate = plus(days, DateTimeUnit.DAY)

/** "22 Dec" */
fun LocalDate.toShortText(): String = "$day ${monthName.take(3)}"

/** "Tue 22 Dec" */
fun LocalDate.toShortTextWithDay(): String = "${dayName.take(3)} ${toShortText()}"

/** "Today", "Tomorrow", "Yesterday" or "25 Dec". Earlier versions could save an unreadable date, which must not crash a list. */
fun formatDate(text: String, today: LocalDate): String {
    val date = parseDate(text) ?: return "No date"
    return when (date) {
        today -> "Today"
        today.plusDays(1) -> "Tomorrow"
        today.plusDays(-1) -> "Yesterday"
        else -> date.toShortText()
    }
}

/** "Mon 26 Jun" */
fun formatDateShort(text: String): String = parseDate(text)?.toShortTextWithDay() ?: "No date"

/** The seven dates of the week that contains `date`. */
fun weekDates(date: LocalDate, startsOnSunday: Boolean): List<LocalDate> {
    val daysIn = if (startsOnSunday) (date.dayIndex + 1) % 7 else date.dayIndex
    return List(7) { date.plusDays(it - daysIn) }
}

/** "November", or "November – December" when the dates are in both. Adds the year when it is not this one. */
fun formatMonths(dates: List<LocalDate>, today: LocalDate): String {
    val from = dates.first().monthName
    val to = dates.last().monthName
    val months = if (from == to) to else "$from – $to"
    return if (dates.last().year == today.year) months else "$months ${dates.last().year}"
}

/** Monday is 0. */
fun dayNameOf(day: Int): String = DAY_NAMES[day]
