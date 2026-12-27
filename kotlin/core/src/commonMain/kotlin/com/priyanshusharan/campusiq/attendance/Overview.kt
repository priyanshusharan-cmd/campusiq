package com.priyanshusharan.campusiq.attendance

import com.priyanshusharan.campusiq.model.AttendanceRecord
import com.priyanshusharan.campusiq.model.Subject
import com.priyanshusharan.campusiq.schedule.monthName
import com.priyanshusharan.campusiq.schedule.parseDate
import com.priyanshusharan.campusiq.schedule.plusDays
import com.priyanshusharan.campusiq.text.capitalise
import com.priyanshusharan.campusiq.text.plainNumber
import com.priyanshusharan.campusiq.text.roundHalfUp
import kotlinx.datetime.DateTimeUnit
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalTime
import kotlinx.datetime.atTime
import kotlinx.datetime.plus

/** Below target first, then the fewest misses left, then subjects without classes. */
private val Weather.urgency: Int
    get() = when (this) {
        Weather.RAIN -> 0
        Weather.CLOUDY, Weather.CLEAR -> 1
        Weather.UNKNOWN -> 2
    }

fun sortByUrgency(attendance: List<SubjectAttendance>): List<SubjectAttendance> = attendance.sortedWith(
    compareBy<SubjectAttendance> { it.weather.urgency }
        .thenBy { if (it.weather.urgency == 1) it.canMiss else 0 }
        .thenBy { it.percentage - it.target }
        .thenBy(String.CASE_INSENSITIVE_ORDER) { it.subjectName },
)

/** For a sentence about a target. A percentage that reads the same as the target is "right on" it, never "above". */
fun comparePercent(percentage: Double, target: Double): String = when {
    percentage < target -> "below"
    roundHalfUp(percentage) == target -> "right on"
    else -> "above"
}

/** The two lines beside the overall percentage. */
fun describeOverall(overall: OverallAttendance): Answer = with(overall) {
    if (totalClasses == 0) return Answer("No Classes Counted Yet", "It starts after your first class")
    return Answer("${capitalise(comparePercent(percentage, target))} Your ${plainNumber(target)}% Target", "$present of $totalClasses ${if (totalClasses == 1) "class" else "classes"} attended")
}

data class TrendPoint(val label: String, val value: Double)

/** The first day attendance can exist. Without a semester start, that is the first mark. */
private fun AttendanceSources.firstDay(): LocalDate? {
    val start = semester?.start?.ifEmpty { null } ?: records.minOfOrNull(AttendanceRecord::date) ?: return now.date
    return parseDate(start)
}

/** Overall attendance at the end of each month, and now. Months before the first class are left out. */
fun monthlyTrend(subjects: List<Subject>, target: Double, sources: AttendanceSources): List<TrendPoint> = with(sources) {
    val start = firstDay() ?: return emptyList()
    val semesterEnd = semester?.end?.ifEmpty { null }?.let { parseDate(it) ?: return emptyList() }
    val end = minOf(semesterEnd ?: now.date, now.date)
    if (start > end) return emptyList()

    val lastMonth = LocalDate(end.year, end.month, 1)
    val months = generateSequence(LocalDate(start.year, start.month, 1)) { it.plus(1, DateTimeUnit.MONTH) }.takeWhile { it <= lastMonth }
    return months.mapNotNull { month ->
        val until = month.plus(1, DateTimeUnit.MONTH).plusDays(-1)
        val then = if (month == lastMonth) sources
        else copy(now = until.atTime(LocalTime(23, 59, 59, 999_000_000)), records = records.filter { it.date <= until.toString() })
        val overall = summarizeOverall(subjects.map { summarizeSubject(it, target, then) }, target)
        if (overall.totalClasses > 0) TrendPoint(month.monthName.take(3), overall.percentage) else null
    }.toList()
}
