package com.priyanshusharan.campusiq.attendance

import com.priyanshusharan.campusiq.model.UNLIMITED
import com.priyanshusharan.campusiq.schedule.ClassOccurrence
import com.priyanshusharan.campusiq.schedule.classesOnDate
import com.priyanshusharan.campusiq.schedule.hasClassEnded
import com.priyanshusharan.campusiq.schedule.plusDays
import com.priyanshusharan.campusiq.text.formatPercent
import com.priyanshusharan.campusiq.text.plainNumber

/** Stops the search when a semester has no end date. */
private const val MAX_DAYS_AHEAD = 300

/** The next classes of a subject that are not counted yet, soonest first. Marked classes are counted already. */
fun upcomingClasses(subjectId: String, sources: AttendanceSources, limit: Int): List<ClassOccurrence> = with(sources) {
    val own = entries.filter { it.subjectId == subjectId }
    (0..MAX_DAYS_AHEAD).asSequence()
        .map { now.date.plusDays(it).toString() }
        .flatMap { date -> classesOnDate(own, date, semester, events).map { ClassOccurrence(date, it) } }
        .filter { (date, entry) -> !hasClassEnded(entry, date, now) && recordOf(subjectId, date, entry.id) == null }
        .take(limit)
        .toList()
}

data class ForecastStep(
    val date: String,
    val entryId: String,
    /** Attendance after going to this class and every one before it. */
    val percentage: Double,
    val weather: Weather,
)

data class Recovery(
    /** The classes to attend, in order. */
    val steps: List<ForecastStep>,
    /** False when the semester has too few classes left to reach the target. */
    val reachesTarget: Boolean,
)

/** What attending each of the next classes does for a subject below its target. Null when it is not below, or cannot recover. */
fun forecastRecovery(attendance: SubjectAttendance, sources: AttendanceSources): Recovery? = with(attendance) {
    if (totalClasses == 0 || needToAttend == 0 || needToAttend == UNLIMITED) return null
    val steps = upcomingClasses(subjectId, sources, needToAttend).mapIndexed { index, (date, entry) ->
        val after = simulateAttending(present, totalClasses, index + 1)
        val outlook = AttendanceOutlook(after.total, after.percentage, target, canMiss(after.present, after.total, target), needToAttend - index - 1)
        ForecastStep(date, entry.id, after.percentage, outlook.weather)
    }
    return Recovery(steps, reachesTarget = steps.size == needToAttend)
}

private fun describeRecovery(attendance: SubjectAttendance, recovery: Recovery?): Answer = with(attendance) {
    val goal = "${plainNumber(target)}%"
    if (needToAttend == UNLIMITED) return Answer("You Can't Get Back to $goal", "One miss is already too many for this target.")
    val title = if (needToAttend == 1) "Attend the Next One to Be Safe" else "Attend the Next $needToAttend to Be Safe"
    val last = recovery?.steps?.lastOrNull() ?: return Answer(title, "That gets you back to $goal.")
    // The forecast strip follows this line.
    if (recovery.reachesTarget) return Answer(title, "What happens if you go to each one:")
    val left = if (recovery.steps.size == 1) "the one class" else "all ${recovery.steps.size} classes"
    return Answer("You Can't Get Back to $goal", "Going to $left left gets you to ${formatPercent(last.percentage, target)}:")
}

/** The first thing on a subject's page: what to do about its attendance. */
fun answerSubject(attendance: SubjectAttendance, recovery: Recovery?): Answer = with(attendance) {
    if (totalClasses == 0) return Answer("No Classes Counted Yet", "Attendance starts after the first class.")
    if (isBelowTarget) return describeRecovery(attendance, recovery)
    if (canMiss == UNLIMITED) return Answer("You Can Miss Any Class", "Your target is 0%, so there is no limit.")

    val after = attendancePercentage(present, totalClasses + 1)
    val change = "Missing the next one takes you from ${formatPercent(percentage, target)} to ${formatPercent(after, target)}"
    return when (canMiss) {
        0 -> Answer("Don't Miss the Next One", "$change, below your ${plainNumber(target)}% target.")
        1 -> Answer("You Can Miss One More", "$change.")
        else -> Answer("You Can Miss $canMiss More", "$change.")
    }
}

enum class WhatIfPlan { MISS, ATTEND }

data class WhatIf(val weather: Weather, val answer: Answer)

/** Where a subject would stand after missing or attending some classes in a row. */
fun describeWhatIf(attendance: SubjectAttendance, plan: WhatIfPlan, count: Int): WhatIf {
    val target = attendance.target
    val after = when (plan) {
        WhatIfPlan.MISS -> simulateMissing(attendance.present, attendance.totalClasses, count)
        WhatIfPlan.ATTEND -> simulateAttending(attendance.present, attendance.totalClasses, count)
    }
    val misses = canMiss(after.present, after.total, target)
    val needed = needToAttend(after.present, after.total, target)
    val outlook = AttendanceOutlook(after.total, after.percentage, target, misses, needed)
    val goal = "${plainNumber(target)}%"
    val detail = if (outlook.isBelowTarget) {
        "Below your $goal target. " + when (needed) {
            UNLIMITED -> "You could not get back to it."
            1 -> "You would have to attend the next class after that."
            else -> "You would have to attend the next $needed classes after that."
        }
    } else {
        "That meets your $goal target." + when (misses) {
            UNLIMITED -> ""
            0 -> " You could not miss another one."
            else -> " You could still miss $misses more."
        }
    }
    return WhatIf(outlook.weather, Answer("You Would Be at ${formatPercent(after.percentage, target)}", detail))
}
