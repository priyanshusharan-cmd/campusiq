package com.priyanshusharan.campusiq.ai.offline

import com.priyanshusharan.campusiq.attendance.SubjectAttendance
import com.priyanshusharan.campusiq.attendance.answerSubject
import com.priyanshusharan.campusiq.attendance.attendancePercentage
import com.priyanshusharan.campusiq.attendance.canMiss
import com.priyanshusharan.campusiq.attendance.describeOutlook
import com.priyanshusharan.campusiq.attendance.needToAttend
import com.priyanshusharan.campusiq.attendance.sortByUrgency
import com.priyanshusharan.campusiq.classes.countClasses
import com.priyanshusharan.campusiq.model.AttendanceStatus
import com.priyanshusharan.campusiq.model.UNLIMITED
import com.priyanshusharan.campusiq.model.markLabel
import com.priyanshusharan.campusiq.schedule.formatDateShort
import com.priyanshusharan.campusiq.schedule.formatTime
import com.priyanshusharan.campusiq.schedule.parseDate
import com.priyanshusharan.campusiq.schedule.plusDays
import com.priyanshusharan.campusiq.text.formatPercent
import com.priyanshusharan.campusiq.text.joinWithAnd
import com.priyanshusharan.campusiq.text.plainNumber
import kotlinx.datetime.LocalDate

private const val NOT_MARKED = "Not Marked classes are counted as Attended."
private const val NOTHING_COUNTED = "No classes have been counted yet. Once they are, I can tell you how many you can miss."

internal fun Asked.chosen(college: College) = courses.ifEmpty { college.courses }
internal val CollegeSubject.bold get() = "**${subject.name}**"
internal val CollegeSubject.line get() = "- **${subject.name}:**"
private val SubjectAttendance.shown get() = formatPercent(percentage, target)

/** The subject that needs attention first. */
private fun byUrgency(courses: List<CollegeSubject>): List<CollegeSubject> {
    val order = sortByUrgency(courses.map { it.attendance }).map { it.subjectId }
    return courses.sortedBy { order.indexOf(it.subject.id) }
}

internal fun answerAttendance(asked: Asked, college: College): String {
    val courses = byUrgency(asked.chosen(college))
    courses.singleOrNull()?.let { course ->
        val attendance = course.attendance
        if (attendance.totalClasses == 0) return "No ${course.bold} classes have been counted yet."
        return "${course.bold} is at ${attendance.shown}, ${attendance.present} of ${attendance.totalClasses} classes: ${describeOutlook(attendance)}.\n\n${answerSubject(attendance, null).detail}"
    }
    val counted = courses.filter { it.attendance.totalClasses > 0 }
    if (counted.isEmpty()) return NOTHING_COUNTED
    val safe = counted.count { it.attendance.canMiss > 0 }
    val lines = courses.map { "${it.line} ${if (it.attendance.totalClasses > 0) "${it.attendance.shown}, " else ""}${describeOutlook(it.attendance)}" }
    return "${if (safe == 0) "You can't skip a class in any subject right now." else "You can skip a class in $safe of ${courses.size} subjects."}\n\n${lines.joinToString("\n")}\n\n$NOT_MARKED"
}

/** The subjects to worry about, or the safest one. */
internal fun answerRanking(asked: Asked, college: College): String {
    val counted = byUrgency(college.courses.filter { it.attendance.totalClasses > 0 })
    if (counted.isEmpty()) return NOTHING_COUNTED
    if (asked.best) {
        val top = counted.sortedWith(compareByDescending<CollegeSubject> { it.attendance.percentage }.thenByDescending { it.attendance.canMiss }).first()
        return "Your best attendance is in ${top.bold}, at ${top.attendance.shown}: ${describeOutlook(top.attendance)}."
    }
    val limit = asked.percent
    val below = counted.filter { it.attendance.percentage < (limit ?: it.attendance.target) }
    if (below.isEmpty()) {
        val closest = counted.first()
        return "Nothing is below ${if (limit == null) "its target" else "${plainNumber(limit)}%"}. The closest is ${closest.bold}, at ${closest.attendance.shown}: ${describeOutlook(closest.attendance)}."
    }
    val lines = below.joinToString("\n") { "${it.line} ${it.attendance.shown}, ${describeOutlook(it.attendance)}" }
    return "${if (below.size == 1) "One subject is" else "${below.size} subjects are"} below ${if (limit == null) "target" else "${plainNumber(limit)}%"}:\n\n$lines"
}

private class Change(
    /** "86% to 79%" */
    val text: String,
    /** Whether that still meets the target. */
    val isSafe: Boolean,
    val next: String,
)

private fun changeOf(attendance: SubjectAttendance, count: Int, attends: Boolean): Change = with(attendance) {
    val newPresent = present + if (attends) count else 0
    val newTotal = totalClasses + count
    val after = attendancePercentage(newPresent, newTotal)
    val left = canMiss(newPresent, newTotal, target)
    val need = needToAttend(newPresent, newTotal, target)
    val goal = "${plainNumber(target)}%"
    val isSafe = after >= target
    val next = when {
        isSafe -> if (left == 0) "After that you could not miss another one." else if (left != UNLIMITED) "After that you could still miss $left." else ""
        need != UNLIMITED -> "You would then have to attend ${if (need == 1) "the next one" else "the next $need"} to get back to $goal."
        else -> "You could not get back to $goal."
    }
    Change("${if (totalClasses > 0) "$shown to " else ""}${formatPercent(after, target)}", isSafe, next)
}

internal fun answerWhatIf(asked: Asked, college: College): String {
    val count = asked.count ?: 1
    val courses = byUrgency(asked.chosen(college))
    val action = "If you ${if (asked.attends) "attend" else "miss"} ${countClasses(count)}"
    courses.singleOrNull()?.let { course ->
        val change = changeOf(course.attendance, count, asked.attends)
        return "$action of ${course.bold}, you go from ${change.text}, ${if (change.isSafe) "which meets" else "below"} your ${plainNumber(course.attendance.target)}% target. ${change.next}".trim()
    }
    val lines = courses.map { course -> changeOf(course.attendance, count, asked.attends).let { "${course.line} ${it.text}, ${if (it.isSafe) "Safe" else "Below Target"}" } }
    return "$action in a subject, it goes from:\n\n${lines.joinToString("\n")}"
}

/** Classes of a subject from now to the end of the semester. Null when the end is not known. */
private fun countLeft(course: CollegeSubject, college: College): Int? {
    val last = college.semester?.end?.ifEmpty { null }?.let(::parseDate) ?: return null
    return generateSequence(college.today.plusDays(1)) { it.plusDays(1) }.takeWhile { it <= last }.sumOf { date -> college.classesOn(date).count { it.course === course } }
}

internal fun answerPercentNeeds(asked: Asked, college: College): String {
    val target = minOf(asked.percent ?: 75.0, 100.0)
    val lines = byUrgency(asked.chosen(college)).map { course ->
        val (present, total) = course.attendance.let { it.present to it.totalClasses }
        val shown = formatPercent(course.attendance.percentage, target)
        if (total == 0) return@map "${course.line} No Classes Yet"
        if (course.attendance.percentage >= target) {
            val left = canMiss(present, total, target)
            return@map "${course.line} already at $shown, ${if (left == 0) "Can't Miss the Next One" else "Can Miss ${if (left == UNLIMITED) "Infinity" else left}"}"
        }
        val need = needToAttend(present, total, target)
        val left = countLeft(course, college)
        if (need == UNLIMITED || (left != null && need > left)) "${course.line} out of reach, now at $shown${if (left == null) "" else " with ${countClasses(left)} left"}"
        else "${course.line} attend the next ${countClasses(need)}, now at $shown"
    }
    return "For ${plainNumber(target)}% attendance:\n\n${lines.joinToString("\n")}"
}

/** The days a question is about, and how to call them. */
private fun daysOf(asked: Asked, college: College): Pair<List<LocalDate>, String> {
    if (asked.week != null) {
        val monday = college.mondayOf(asked.week)
        return (0..6).map { monday.plusDays(it) }.filter { it >= college.today } to if (asked.week == Week.NEXT) "next week" else "the rest of this week"
    }
    val first = asked.date ?: college.today
    if (asked.days != null && asked.days > 0) return List(asked.days) { first.plusDays(it) } to "for ${if (asked.days == 7) "a week" else "${asked.days} days"}"
    return listOf(first) to college.say(first)
}

/** "Can I skip tomorrow?" Counts every class of those days which is not marked yet. */
internal fun answerSkipDay(asked: Asked, college: College): String {
    val (dates, day) = daysOf(asked, college)
    val first = dates.first()
    if (first < college.today) return "That day is over. To mark it as Missed, write \"I missed my classes $day\"."
    val classes = dates.flatMap { date -> college.classesOn(date).map { date to it } }
        .filter { (_, item) -> (asked.courses.isEmpty() || item.course in asked.courses) && (asked.type == null || item.entry.type == asked.type) }
        .filter { (date, item) -> college.statusOf(date, item.entry) == null }
    if (classes.isEmpty()) return if (dates.size == 1 && college.classesOn(first).isEmpty()) describeEmptyDay(first, college) else "There is nothing left to skip $day."

    val counts = classes.groupingBy { it.second.course }.eachCount()
    val results = byUrgency(counts.keys.toList()).map { it to changeOf(it.attendance, counts.getValue(it), attends = false) }
    val risky = results.filter { !it.second.isSafe }.map { it.first }
    val risks = joinWithAnd(risky.map { it.bold })
    val answer = when {
        risky.isEmpty() -> "Yes, you can skip ${if (classes.size == 1) results.first().first.bold else "all ${classes.size} classes"} $day."
        risky.size == results.size -> "Better not. That would put ${if (results.size == 1) risks else "every subject"} below your target."
        else -> "Not all of them. ${if (dates.size == 1) "Go to $risks $day" else "Keep going to $risks"}. The rest is safe to skip."
    }
    val lines = results.map { (course, change) ->
        val count = counts.getValue(course)
        "${course.line} ${change.text}${if (count > 1) " for $count classes" else ""}, ${if (change.isSafe) "Safe to Skip" else "Don't Skip"}"
    }
    return "$answer\n\n${lines.joinToString("\n")}"
}

/** What was marked: on one day, or in total. */
internal fun answerRecord(asked: Asked, college: College): String {
    val date = asked.date
    if (date != null) {
        val classes = college.classesOn(date).filter { asked.courses.isEmpty() || it.course in asked.courses }
        if (classes.isEmpty()) return describeEmptyDay(date, college)
        val lines = classes.map { item ->
            val status = college.statusOf(date, item.entry)
            "- ${formatTime(item.entry.startTime)} ${item.course.bold}: ${if (status == null) "Not Marked" else markLabel(status, date > college.today)}"
        }
        return "Your classes ${college.say(date)}:\n\n${lines.joinToString("\n")}"
    }
    val lines = byUrgency(asked.chosen(college)).map { course ->
        val last = college.data.attendance.filter { it.subjectId == course.subject.id && it.status == AttendanceStatus.ABSENT }.maxOfOrNull { it.date }
        "${course.line} ${course.attendance.present} of ${course.attendance.totalClasses} Attended, ${course.attendance.absent} Missed${if (last == null) "" else ", last on ${formatDateShort(last)}"}"
    }
    return if (lines.isEmpty()) NOTHING_COUNTED else "${lines.joinToString("\n")}\n\n$NOT_MARKED"
}
