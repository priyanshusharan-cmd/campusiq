package com.priyanshusharan.campusiq.ai.changes

import com.priyanshusharan.campusiq.schedule.toTimeText

private val PRINTED_TIME = Regex("""^(\d{1,2})[:.](\d{2})\s*(AM|PM)?$""", RegexOption.IGNORE_CASE)
private val HALF_OF_DAY = Regex("am|pm", RegexOption.IGNORE_CASE)
private const val HALF_DAY = 12 * 60
private const val MOST_COLUMNS = 40
private const val MOST_READINGS = 64

private class Printed(val hour: Int, val minute: Int, val half: String)

private fun readPrinted(raw: String): Printed? {
    val (hour, minute, half) = PRINTED_TIME.find(raw.trim())?.destructured ?: return null
    return Printed(hour.toInt(), minute.toInt(), half.uppercase()).takeIf { it.minute <= 59 && it.hour <= (if (half.isEmpty()) 23 else 12) && (half.isEmpty() || it.hour >= 1) }
}

private fun Printed.exactMinutes() = (hour % 12 + if (half == "PM") 12 else 0) * 60 + minute

/** "9.00 PM" as "21:00". A time without AM or PM is never guessed. */
private fun tidyTime(raw: String): String {
    val printed = readPrinted(raw) ?: return raw.trim()
    return toTimeText(if (printed.half.isEmpty()) printed.hour * 60 + printed.minute else printed.exactMinutes())
}

/** Every time of day a printed time can stand for. */
private fun readings(raw: String): List<Int> {
    val printed = readPrinted(raw) ?: return emptyList()
    if (printed.half.isNotEmpty()) return listOf(printed.exactMinutes())
    if (printed.hour == 0 || printed.hour > 12) return listOf(printed.hour * 60 + printed.minute)
    val morning = printed.hour % 12 * 60 + printed.minute
    return listOf(morning, morning + HALF_DAY)
}

internal data class HeaderTime(val start: String, val end: String, val printed: TimeColumn)

/** The times of a header without AM and PM, when the whole row can be read in only one way. */
internal fun readHeaderTimes(columns: List<TimeColumn>): List<HeaderTime>? {
    if (columns.isEmpty() || columns.size > MOST_COLUMNS) return null
    var solutions = listOf(emptyList<Pair<Int, Int>>())
    for (column in columns) {
        solutions = solutions.flatMap { solution ->
            readings(column.start).flatMap { start ->
                readings(column.end).filter { end -> start >= (solution.lastOrNull()?.second ?: 0) && end > start && end - start < HALF_DAY }.map { end -> solution + (start to end) }
            }
        }
        if (solutions.isEmpty() || solutions.size > MOST_READINGS) return null
    }
    return solutions.singleOrNull()?.mapIndexed { index, (start, end) -> HeaderTime(toTimeText(start), toTimeText(end), columns[index]) }
}

private fun samePlace(a: String, b: String) = a.isEmpty() || b.isEmpty() || a == b

/** Corrects how times are written, and drops rows that are there twice. */
fun cleanTimes(draft: ActionDraft): ActionDraft {
    val headers = readHeaderTimes(draft.timeColumns)
    fun shape(raw: String) = tidyTime(raw).removePrefix("0")
    val classes = mutableListOf<ActionClass>()
    for (entry in draft.classes) {
        var row = entry.copy(start = tidyTime(entry.start), end = tidyTime(entry.end))
        if (headers != null) {
            fun fits(tidy: String, raw: String, header: String, printed: String) = tidy == header || (!HALF_OF_DAY.containsMatchIn(raw) && shape(tidy) == shape(printed))
            val slots = headers.flatMapIndexed { first, start ->
                headers.drop(first).filter { end -> fits(row.start, entry.start, start.start, start.printed.start) && fits(row.end, entry.end, end.end, end.printed.end) }.map { start.start to it.end }
            }.distinct()
            slots.singleOrNull()?.let { (start, end) -> row = row.copy(start = start, end = end) }
        }
        val index = classes.indexOfFirst { other ->
            keyOf(other.subject) == keyOf(row.subject) && other.day == row.day && other.date == row.date && other.start == row.start && other.end == row.end && other.type == row.type &&
                samePlace(keyOf(other.room), keyOf(row.room)) && samePlace(other.color, row.color)
        }
        if (index < 0) classes += row
        else classes[index] = classes[index].let { it.copy(room = it.room.ifEmpty { row.room }, color = it.color.ifEmpty { row.color }) }
    }
    return draft.copy(classes = classes)
}
