package com.priyanshusharan.campusiq.ai.offline

import com.priyanshusharan.campusiq.classes.countClasses
import com.priyanshusharan.campusiq.model.ClassType
import com.priyanshusharan.campusiq.model.Hours
import com.priyanshusharan.campusiq.model.markLabel
import com.priyanshusharan.campusiq.schedule.MinuteRange
import com.priyanshusharan.campusiq.schedule.dayIndex
import com.priyanshusharan.campusiq.schedule.dayName
import com.priyanshusharan.campusiq.schedule.formatDateShort
import com.priyanshusharan.campusiq.schedule.formatTime
import com.priyanshusharan.campusiq.schedule.formatTimeRange
import com.priyanshusharan.campusiq.schedule.minuteOfDay
import com.priyanshusharan.campusiq.schedule.monthName
import com.priyanshusharan.campusiq.schedule.plusDays
import com.priyanshusharan.campusiq.schedule.toTimeText
import com.priyanshusharan.campusiq.text.countOf
import com.priyanshusharan.campusiq.today.formatMinutes
import kotlinx.datetime.LocalDate

private val PartOfDay.range: MinuteRange
    get() = when (this) {
        PartOfDay.MORNING -> MinuteRange(0, 12 * 60)
        PartOfDay.AFTERNOON -> MinuteRange(12 * 60, 17 * 60)
        PartOfDay.EVENING -> MinuteRange(17 * 60, 24 * 60)
    }
private val PartOfDay.word get() = name.lowercase()

/** Shorter gaps are only the walk to the next room. */
private const val SHORTEST_BREAK = 20
private const val DAYS_AHEAD = 28

private fun timeAt(minute: Int) = formatTime(toTimeText(minute))

private fun Asked.matches(item: CollegeClass) = (courses.isEmpty() || item.course in courses) && (type == null || item.entry.type == type)

/** " of Computer Networks", or nothing when it is about every subject. */
private val Asked.aboutCourses get() = if (courses.isEmpty()) "" else " of ${courses.joinToString(" and ") { it.subject.name }}"

private fun Asked.count(classes: Int) = if (type == ClassType.LAB) countOf(classes, "lab") else countClasses(classes)

/** The class that takes place at a time of day. */
private fun College.runningAt(classes: List<CollegeClass>, minute: Int) = classes.find { item -> rangeOf(item.entry).let { minute >= it.start && minute < it.end } }

/** "today", "tomorrow", or "on Friday 25 December". */
internal fun College.say(date: LocalDate): String = when (date) {
    today -> "today"
    today.plusDays(1) -> "tomorrow"
    today.plusDays(-1) -> "yesterday"
    else -> "on ${date.dayName} ${date.day} ${date.monthName}"
}

/** "this afternoon", "tomorrow afternoon", or "on Friday 25 December in the afternoon". */
private fun College.say(date: LocalDate, part: PartOfDay?): String {
    val day = say(date)
    return when {
        part == null -> day
        date == today -> "this ${part.word}"
        day.startsWith("on ") -> "$day in the ${part.word}"
        else -> "$day ${part.word}"
    }
}

/** "9:00 – 10:00 AM: **Computer Networks**, Room 202" */
private fun describe(item: CollegeClass): String {
    val room = item.entry.room.trim()
    val isUnnamedLab = item.entry.type == ClassType.LAB && !"$room ${item.course.subject.name}".contains("lab", ignoreCase = true)
    val details = listOfNotNull(if (isUnnamedLab) "lab" else null, room.ifEmpty { null })
    return "${formatTimeRange(item.entry)}: **${item.course.subject.name}**${details.joinToString("") { ", $it" }}"
}

/** "**Computer Networks**, 9:00 – 10:00 AM, Room 202", to end a sentence with. */
private fun name(item: CollegeClass) = listOf("**${item.course.subject.name}**", formatTimeRange(item.entry), item.entry.room.trim()).filter { it.isNotEmpty() }.joinToString(", ")

private fun short(date: LocalDate) = formatDateShort(date.toString())

/** Why a day has no classes. */
internal fun describeEmptyDay(date: LocalDate, college: College): String {
    val day = college.say(date)
    val start = college.semester?.start.orEmpty()
    val end = college.semester?.end.orEmpty()
    return when {
        college.isHoliday(date) -> "${short(date)} is a holiday, so there are no classes."
        start.isNotEmpty() && date.toString() < start -> "Your semester starts on ${formatDateShort(start)}, so there are no classes $day."
        end.isNotEmpty() && date.toString() > end -> "Your semester ends on ${formatDateShort(end)}, so there are no classes $day."
        else -> "You have no classes $day."
    }
}

internal fun College.mondayOf(week: Week): LocalDate = today.plusDays(-today.dayIndex + if (week == Week.NEXT) 7 else 0)

private fun answerWeek(asked: Asked, week: Week, college: College): String {
    val monday = college.mondayOf(week)
    val days = (0..6).map { monday.plusDays(it) }.map { date -> date to college.classesOn(date).filter(asked::matches) }
    val total = days.sumOf { it.second.size }
    val word = if (week == Week.NEXT) "next" else "this"
    if (total == 0) return "You have no classes${asked.aboutCourses} $word week."
    val lines = days.mapNotNull { (date, classes) ->
        when {
            college.isHoliday(date) -> "- **${short(date)}:** Holiday"
            classes.isEmpty() -> null
            else -> "- **${short(date)}:** ${classes.joinToString(", ") { "${it.course.label} ${formatTime(it.entry.startTime)}" }}"
        }
    }
    return "You have ${asked.count(total)}${asked.aboutCourses} $word week:\n\n${lines.joinToString("\n")}"
}

internal fun answerSchedule(asked: Asked, college: College): String {
    if (asked.week != null && asked.date == null) return answerWeek(asked, asked.week, college)
    val date = asked.date ?: college.today
    val time = college.say(date, asked.part)
    val all = college.classesOn(date)
    if (all.isEmpty()) return describeEmptyDay(date, college)
    if (asked.minute != null) {
        val running = college.runningAt(all, asked.minute)
        return if (running != null) "You have ${name(running)}." else "You have no class ${college.say(date)} at ${timeAt(asked.minute)}."
    }
    val range = asked.part?.range
    val classes = all.filter { item -> asked.matches(item) && (range == null || college.rangeOf(item.entry).start.let { it >= range.start && it < range.end }) }
    if (classes.isEmpty()) return "You have no classes${asked.aboutCourses} $time."
    if (asked.edge != null) return "Your ${asked.edge.name.lowercase()} class $time is ${name(if (asked.edge == Edge.FIRST) classes.first() else classes.last())}."
    val left = classes.count { college.rangeOf(it.entry).start > college.now.minuteOfDay }
    val progress = when {
        date != college.today || left == classes.size -> ""
        left == 0 -> "\n\nAll of them have started or are over."
        else -> "\n\n$left of them ${if (left == 1) "is" else "are"} still to come."
    }
    return "You have ${asked.count(classes.size)}${asked.aboutCourses} $time:\n\n${classes.joinToString("\n") { "- ${describe(it)}" }}$progress"
}

/** The next class that has not started yet. */
private fun findNextClass(asked: Asked, college: College): Pair<LocalDate, CollegeClass>? = (0..DAYS_AHEAD).firstNotNullOfOrNull { days ->
    val date = college.today.plusDays(days)
    college.classesOn(date).find { asked.matches(it) && (days > 0 || college.rangeOf(it.entry).start > college.now.minuteOfDay) }?.let { date to it }
}

internal fun answerNextClass(asked: Asked, college: College): String {
    val minute = college.now.minuteOfDay
    val current = college.runningAt(college.classesOn(college.today).filter(asked::matches), minute)
    fun place(item: CollegeClass) = if (item.entry.room.isEmpty()) "" else ", ${item.entry.room}"
    val now = if (current == null) "" else "**${current.course.subject.name}** is on until ${formatTime(current.entry.endTime)}${place(current)}. "
    val (date, item) = findNextClass(asked, college) ?: return "$now${if (current != null) "After that, nothing" else "Nothing"}${asked.aboutCourses} is planned in the next ${DAYS_AHEAD / 7} weeks."
    val wait = if (date == college.today) ", in ${formatMinutes(college.rangeOf(item.entry).start - minute)}" else ""
    val lab = if (asked.type == ClassType.LAB) " lab" else ""
    return "$now${if (current != null) "Then" else "Next is"} **${item.course.subject.name}**$lab ${college.say(date)} at ${formatTime(item.entry.startTime)}$wait${place(item)}."
}

/** The last class that is over, and what was marked for it. */
internal fun answerLastClass(asked: Asked, college: College): String {
    for (days in 0..DAYS_AHEAD) {
        val date = college.today.plusDays(-days)
        val item = college.classesOn(date).findLast { asked.matches(it) && (days > 0 || college.rangeOf(it.entry).end <= college.now.minuteOfDay) } ?: continue
        val status = college.statusOf(date, item.entry)?.let { markLabel(it, isPlan = false) } ?: "Not Marked"
        return "The last one was **${item.course.subject.name}** ${college.say(date)}, ${formatTimeRange(item.entry)}: $status."
    }
    return "No class${asked.aboutCourses} took place in the last ${DAYS_AHEAD / 7} weeks."
}

internal fun answerRoom(asked: Asked, college: College): String {
    if (asked.courses.isEmpty()) return answerNextClass(asked, college)
    return asked.courses.joinToString("\n") { course ->
        val name = "**${course.subject.name}**"
        val next = findNextClass(Asked(courses = listOf(course), type = asked.type), college)
        val room = next?.second?.entry?.room
        when {
            next == null -> "$name has no class planned."
            room.isNullOrEmpty() -> "No room is saved for $name. Open the class in Timetable to add it."
            else -> "$name is in $room, next ${college.say(next.first)} at ${formatTime(next.second.entry.startTime)}."
        }
    }
}

/** The time between classes, inside college hours. */
private fun findGaps(classes: List<CollegeClass>, college: College, limits: MinuteRange): List<MinuteRange> {
    val open = college.rangeOf(college.hours)
    val end = minOf(open.end, limits.end)
    var from = maxOf(open.start, limits.start)
    val gaps = mutableListOf<MinuteRange>()
    for (range in classes.map { college.rangeOf(it.entry) }.sortedBy { it.start }) {
        if (minOf(range.start, end) - from >= SHORTEST_BREAK) gaps += MinuteRange(from, minOf(range.start, end))
        from = maxOf(from, range.end)
    }
    if (end - from >= SHORTEST_BREAK) gaps += MinuteRange(from, end)
    return gaps
}

internal fun answerFree(asked: Asked, college: College): String {
    val date = asked.date ?: college.today
    val classes = college.classesOn(date)
    if (classes.isEmpty()) return "Yes, you're free all day. ${describeEmptyDay(date, college)}"
    if (asked.minute != null) {
        val busy = college.runningAt(classes, asked.minute)
        return if (busy != null) "No, you have ${name(busy)}." else "Yes, you have no class ${college.say(date)} at ${timeAt(asked.minute)}."
    }
    val limits = asked.part?.range ?: MinuteRange(0, 48 * 60)
    val gaps = findGaps(classes, college, limits)
    val time = college.say(date, asked.part)
    if (gaps.isEmpty()) return "No, you have classes $time without a break."
    if (asked.part != null && gaps.size == 1 && classes.none { college.rangeOf(it.entry).overlaps(limits) }) return "Yes, you have no classes $time."
    return "You're free $time:\n\n" + gaps.joinToString("\n") { "- ${formatTimeRange(Hours(toTimeText(it.start), toTimeText(it.end)))}, ${formatMinutes(it.end - it.start)}" }
}

internal fun answerHolidays(asked: Asked, college: College): String {
    if (asked.date != null) return if (college.isHoliday(asked.date)) "Yes, ${short(asked.date)} is a holiday." else "No holiday is saved for ${short(asked.date)}."
    val coming = college.data.events.keys.filter { it >= college.today.toString() }.sorted()
    if (coming.isEmpty()) return "No holidays are saved from today on. To add one, tap its date in the month view of Timetable."
    return "Your next ${if (coming.size == 1) "holiday is" else "holidays are"}:\n\n${coming.take(10).joinToString("\n") { "- ${formatDateShort(it)}" }}"
}
