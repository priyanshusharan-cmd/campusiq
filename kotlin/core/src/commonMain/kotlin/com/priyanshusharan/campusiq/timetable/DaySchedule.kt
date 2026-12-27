package com.priyanshusharan.campusiq.timetable

import com.priyanshusharan.campusiq.attendance.SubjectAttendance
import com.priyanshusharan.campusiq.attendance.describeOutlook
import com.priyanshusharan.campusiq.attendance.describeOutlookBriefly
import com.priyanshusharan.campusiq.attendance.findClassRecord
import com.priyanshusharan.campusiq.data.AppData
import com.priyanshusharan.campusiq.data.classesOn
import com.priyanshusharan.campusiq.data.subjectAttendance
import com.priyanshusharan.campusiq.model.AttendanceStatus
import com.priyanshusharan.campusiq.model.ClassType
import com.priyanshusharan.campusiq.model.DayEvent
import com.priyanshusharan.campusiq.model.SemesterBounds
import com.priyanshusharan.campusiq.model.Subject
import com.priyanshusharan.campusiq.model.SubjectClass
import com.priyanshusharan.campusiq.model.TimeSlot
import com.priyanshusharan.campusiq.model.label
import com.priyanshusharan.campusiq.schedule.MINUTES_PER_DAY
import com.priyanshusharan.campusiq.schedule.collegeDate
import com.priyanshusharan.campusiq.schedule.formatShortTimeRange
import com.priyanshusharan.campusiq.schedule.minuteOfDay
import com.priyanshusharan.campusiq.schedule.timeToMinutes
import com.priyanshusharan.campusiq.schedule.toMinuteRange
import com.priyanshusharan.campusiq.text.capitalise
import kotlinx.datetime.DayOfWeek
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.daysUntil

enum class ClassMoment { PAST, NOW, LATER }

/** One class on one date, with everything the timetable shows about it. */
data class ScheduledClass(
    val item: SubjectClass,
    val date: LocalDate,
    val moment: ClassMoment,
    /** What the student marked. */
    val status: AttendanceStatus?,
    val attendance: SubjectAttendance?,
)

data class DaySchedule(
    val date: LocalDate,
    val isToday: Boolean,
    val isInSemester: Boolean,
    /** Set when a holiday replaces the classes. */
    val event: DayEvent?,
    val classes: List<ScheduledClass>,
)

private fun moment(slot: TimeSlot, date: LocalDate, collegeHours: TimeSlot, now: LocalDateTime): ClassMoment {
    val minute = date.daysUntil(now.date) * MINUTES_PER_DAY + now.minuteOfDay
    val range = toMinuteRange(slot, collegeHours)
    return when {
        range.end <= minute -> ClassMoment.PAST
        range.start <= minute -> ClassMoment.NOW
        else -> ClassMoment.LATER
    }
}

fun isInSemester(date: String, semester: SemesterBounds?): Boolean =
    (semester?.start.isNullOrEmpty() || date >= semester.start) && (semester?.end.isNullOrEmpty() || date <= semester.end)

/** Everything about one date in the timetable. */
fun AppData.schedule(date: LocalDate, now: LocalDateTime, attendance: List<SubjectAttendance> = subjectAttendance(now)): DaySchedule {
    val text = date.toString()
    val hours = settings.collegeHours
    val onDate = this.attendance.filter { it.date == text }
    return DaySchedule(
        date = date,
        isToday = date == collegeDate(now, hours),
        isInSemester = isInSemester(text, profile?.bounds),
        event = events[text],
        classes = classesOn(date).map { item ->
            ScheduledClass(
                item = item,
                date = date,
                moment = moment(item, date, hours, now),
                status = findClassRecord(item.subject.id, text, item.id, timetable, onDate)?.status,
                attendance = attendance.find { it.subjectId == item.subject.id },
            )
        },
    )
}

/** What matters about a class right now, in a few words. */
fun ScheduledClass.describeState(isToday: Boolean): String = when {
    status != null -> status.label
    moment == ClassMoment.NOW -> "Happening Now"
    moment == ClassMoment.PAST -> if (isToday) "Not Marked Yet" else "Counted as Attended"
    else -> attendance?.let(::describeOutlook).orEmpty()
}

private val ScheduledClass.briefState: String
    get() = when {
        status != null -> status.label
        moment == ClassMoment.PAST -> "Not Marked"
        else -> attendance?.let(::describeOutlookBriefly).orEmpty()
    }

private val TimeSlot.isOnTheHour get() = timeToMinutes(startTime) % 60 == 0 && timeToMinutes(endTime) % 60 == 0

/** The one line under a class: "Room 202, Can Miss 3". Says the time too when the hours beside it are not exact. */
val ScheduledClass.note: String
    get() {
        val room = item.entry.room.trim()
        val type = if (item.entry.type == ClassType.LAB && !room.contains("lab", ignoreCase = true)) "lab" else ""
        val time = if (item.isOnTheHour) "" else formatShortTimeRange(item)
        return capitalise(listOf(time, room, type, briefState).filter { it.isNotEmpty() }.joinToString(", "))
    }

/** Leaves out a Saturday or Sunday with nothing on it, so the other days get more room. `selected` always stays. */
fun hideFreeWeekend(days: List<DaySchedule>, selected: LocalDate): List<DaySchedule> = days.filter {
    val isWeekend = it.date.dayOfWeek == DayOfWeek.SATURDAY || it.date.dayOfWeek == DayOfWeek.SUNDAY
    !isWeekend || it.isToday || it.date == selected || it.event != null || it.classes.isNotEmpty()
}

/** Initials with one more letter of the last word: "DSt" for Data Structures, "DSy" for Database Systems. */
private fun longerInitials(name: String): String {
    val words = name.trim().split(Regex("""\s+"""))
    return words.dropLast(1).joinToString("") { it.take(1).uppercase() } + words.last().take(1).uppercase() + words.last().drop(1).take(1).lowercase()
}

/** Labels for a crowded week: "CN" when it is clear, otherwise something that tells "DS" and "DS" apart. */
fun shortLabels(subjects: List<Subject>): Map<String, String> = subjects.associate { subject ->
    val rivals = subjects.filter { it.id != subject.id && it.shortName == subject.shortName }
    val label = longerInitials(subject.name)
    subject.id to when {
        rivals.isEmpty() -> subject.shortName
        rivals.all { longerInitials(it.name) != label } -> label
        else -> subject.code.ifEmpty { subject.shortName }
    }
}
