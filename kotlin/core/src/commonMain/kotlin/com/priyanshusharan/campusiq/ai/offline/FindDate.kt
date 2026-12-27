package com.priyanshusharan.campusiq.ai.offline

import com.priyanshusharan.campusiq.schedule.dayIndex
import com.priyanshusharan.campusiq.schedule.minuteOfDay
import com.priyanshusharan.campusiq.schedule.plusDays
import kotlin.math.abs
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.daysUntil

enum class PartOfDay { MORNING, AFTERNOON, EVENING }
enum class Week { THIS, NEXT }

data class When(
    val date: LocalDate? = null,
    val week: Week? = null,
    /** Several days in a row, as in "for a week" or "the next 3 days". */
    val days: Int? = null,
    val part: PartOfDay? = null,
    /** Minutes since midnight. */
    val minute: Int? = null,
    /** The question without the words above, so that their numbers are not taken for something else. */
    val rest: String,
)

private const val MONTHS = "jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec"
private val WEEKDAYS = listOf("mon", "tue", "wed", "thu", "fri", "sat", "sun")
private val WEEKDAY = Regex("""\b(?:(next|last|this|coming|on)\s+)?(mon(?:day)?|tue(?:s|sday)?|wed(?:s|nesday)?|thu(?:r|rs|rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)\b(?:'s)?""")
private val DAY_FIRST = Regex("""\b(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?($MONTHS)[a-z]*\b""")
private val MONTH_FIRST = Regex("""\b($MONTHS)[a-z]*\s+(\d{1,2})(?:st|nd|rd|th)?\b""")
private val IN_NUMBERS = Regex("""\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b""")
private val CLOCK = Regex("""\b(?:at\s+)?(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)\b|\bat\s+(\d{1,2})(?:[:.](\d{2}))?\b(?!\.\d|\s*(?:%|percent|[cs]?gpa))""")
private val SPAN = Regex("""\b(?:for|the next|next)\s+(?:(\d{1,2}) days|(?:a|1|the whole|a whole|the entire) week)\b""")
private val RELATIVE = Regex("""\b(day after tomorrow|day before yesterday|tomorrow|tmrw|tmr|yesterday|today|tonight)\b""")
private val RELATIVE_DAYS = mapOf("day after tomorrow" to 2, "day before yesterday" to -2, "tomorrow" to 1, "tmrw" to 1, "tmr" to 1, "yesterday" to -1, "today" to 0, "tonight" to 0)
private val NOW = Regex("""\bnow\b""")
private val PART = Regex("""\b(morning|afternoon|evening)\b""")
private val WEEK = Regex("""\b(this|next) week\b""")

/** "At 2" means the afternoon: no class starts at 2 at night. */
private const val FIRST_MORNING_HOUR = 7

/** The year that puts a day closest to today. Null for a day that does not exist. */
private fun closestDate(day: Int, month: Int, today: LocalDate): LocalDate? =
    (today.year - 1..today.year + 1).mapNotNull { year -> runCatching { LocalDate(year, month, day) }.getOrNull() }.minByOrNull { abs(today.daysUntil(it)) }

/** The weekday on or after today, or on or before it when the question looks back. "Next" and "last" never mean today. */
private fun closestWeekday(name: String, word: String, today: LocalDate, looksBack: Boolean): LocalDate {
    val wanted = WEEKDAYS.indexOf(name.take(3))
    val isBefore = word == "last" || (looksBack && word != "next" && word != "coming")
    val distance = (if (isBefore) today.dayIndex - wanted else wanted - today.dayIndex).mod(7)
    val days = if (distance == 0 && (word == "next" || word == "last")) 7 else distance
    return today.plusDays(if (isBefore) -days else days)
}

private fun findDay(text: String, today: LocalDate, looksBack: Boolean): Pair<LocalDate?, String>? {
    fun month(name: String) = MONTHS.split('|').indexOf(name) + 1
    RELATIVE.find(text)?.let { return today.plusDays(RELATIVE_DAYS.getValue(it.groupValues[1])) to it.value }
    DAY_FIRST.find(text)?.let { return closestDate(it.groupValues[1].toInt(), month(it.groupValues[2]), today) to it.value }
    MONTH_FIRST.find(text)?.let { return closestDate(it.groupValues[2].toInt(), month(it.groupValues[1]), today) to it.value }
    IN_NUMBERS.find(text)?.let { return closestDate(it.groupValues[1].toInt(), it.groupValues[2].toInt(), today) to it.value }
    return WEEKDAY.find(text)?.let { closestWeekday(it.groupValues[2], it.groupValues[1], today, looksBack) to it.value }
}

/** Reads the day, week and time out of a question in small letters. */
fun findDate(text: String, now: LocalDateTime, looksBack: Boolean = false): When {
    val found = findDay(text, now.date, looksBack)
    var rest = if (found == null) text else text.replaceFirst(found.second, " ")
    val span = SPAN.find(rest)
    if (span != null) rest = rest.replaceFirst(span.value, " ")
    var minute = if (NOW.containsMatchIn(rest)) now.minuteOfDay else null
    CLOCK.find(rest)?.let { clock ->
        val half = clock.groupValues[3]
        val typed = clock.groupValues[1].ifEmpty { clock.groupValues[4] }.toInt()
        val hour = if (half.isNotEmpty()) typed % 12 + (if (half == "pm") 12 else 0) else if (typed < FIRST_MORNING_HOUR) typed + 12 else typed
        if (hour < 24) {
            minute = hour * 60 + (clock.groupValues[2].ifEmpty { clock.groupValues[5] }.toIntOrNull() ?: 0)
            rest = rest.replaceFirst(clock.value, " ")
        }
    }
    return When(
        date = found?.first,
        week = WEEK.find(rest)?.groupValues?.get(1)?.let { if (it == "next") Week.NEXT else Week.THIS },
        days = span?.let { it.groupValues[1].toIntOrNull() ?: 7 },
        part = PART.find(rest)?.groupValues?.get(1)?.let { PartOfDay.valueOf(it.uppercase()) },
        minute = minute,
        rest = rest,
    )
}
